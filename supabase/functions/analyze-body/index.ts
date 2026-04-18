import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const VALIDATION_PROMPT = `You are DRIPR's input validation system. Evaluate this image:

Classifications:
1. FULL_BODY  — Head to feet visible
2. UPPER_BODY — Head + torso visible (at minimum chest to head)
3. PARTIAL    — Only face, or very small fragment
4. INVALID    — No human / totally unusable

Rules:
- NEVER reject if a human torso is clearly visible — this is UPPER_BODY or higher
- Be VERY lenient: if you can see shoulders or torso, use UPPER_BODY
- Only INVALID for truly unusable images (no person, extreme blur, pure darkness)
- A person partially cut off is still UPPER_BODY`;

const VALIDATION_SCHEMA = {
  type: "function" as const,
  function: {
    name: "validate_image",
    description: "Classify image quality for body analysis",
    parameters: {
      type: "object",
      properties: {
        classification: { type: "string", enum: ["FULL_BODY","UPPER_BODY","PARTIAL","INVALID"] },
        lighting: { type: "string", enum: ["good","acceptable","poor"] },
        clarity: { type: "string", enum: ["clear","acceptable","blurry"] },
        guidance: { type: "string", description: "Friendly guidance if INVALID" },
      },
      required: ["classification","lighting","clarity","guidance"],
      additionalProperties: false,
    },
  },
};

const SYSTEM_PROMPT = `You are DRIPR — an advanced AI appearance intelligence engine.

Perform a comprehensive appearance analysis. Go BEYOND body shape — analyze:

BODY:
- Shoulder width vs waist vs hips
- Torso-to-leg ratio (if full body visible)
- Overall frame: slim / medium / broad
- Posture quality: upright / slouched / forward head / ideal

SKIN & COMPLEXION (if face visible):
- Skin tone: very fair / fair / medium / olive / tan / deep brown / deep
- Undertone: warm / cool / neutral
- This affects colour recommendations significantly

FACE STRUCTURE (if face visible):
- Face shape: oval / round / square / heart / oblong / diamond
- Prominent features: strong jaw / high cheekbones / soft features / angular

VISIBLE ACCESSORIES & STYLING:
- Glasses: yes/no, style if yes (round / rectangular / etc)
- Watch or jewellery visible: yes/no
- Current hair style if visible
- Current clothing style clues

FIT OBSERVATIONS:
- What cuts will work best
- What to avoid
- Specific styling advice tied to their exact proportions and coloring

For UPPER_BODY scans: analyze what's visible. Set leg_to_torso_ratio = 0.
For PARTIAL scans: analyze face/coloring only. Set all body metrics as unknown.
Always be specific — never generic. Every observation must be grounded in what you actually see.`;

const TOOL_SCHEMA = {
  type: "function" as const,
  function: {
    name: "body_analysis",
    description: "Return structured comprehensive appearance analysis",
    parameters: {
      type: "object",
      properties: {
        scan_type: { type: "string", enum: ["FULL_BODY","UPPER_BODY","PARTIAL"] },
        scan_confidence: { type: "string", enum: ["Full","Medium","Low"] },
        scan_note: { type: "string" },
        observations: {
          type: "object",
          properties: {
            shoulder_vs_waist:  { type: "string" },
            waist_vs_hips:      { type: "string" },
            torso_vs_legs:      { type: "string" },
            overall_frame:      { type: "string" },
            posture:            { type: "string" },
          },
          required: ["shoulder_vs_waist","waist_vs_hips","torso_vs_legs","overall_frame","posture"],
        },
        derived_metrics: {
          type: "object",
          properties: {
            shoulder_to_waist_ratio: { type: "number" },
            leg_to_torso_ratio:      { type: "number" },
            frame_type:              { type: "string" },
          },
          required: ["shoulder_to_waist_ratio","leg_to_torso_ratio","frame_type"],
        },
        // Enhanced intelligence fields
        appearance: {
          type: "object",
          properties: {
            skin_tone:    { type: "string", description: "very fair / fair / medium / olive / tan / deep brown / deep" },
            undertone:    { type: "string", description: "warm / cool / neutral / unknown" },
            face_shape:   { type: "string", description: "oval / round / square / heart / oblong / diamond / unknown" },
            posture_note: { type: "string", description: "one-line posture observation" },
            has_glasses:  { type: "boolean" },
            glasses_style:{ type: "string", description: "round / rectangular / aviator / none / unknown" },
            accessories:  { type: "array", items: { type: "string" } },
            hair_note:    { type: "string", description: "brief hair style observation, or unknown" },
          },
          required: ["skin_tone","undertone","face_shape","posture_note","has_glasses","glasses_style","accessories","hair_note"],
        },
        body_shape:        { type: "string" },
        body_type:         { type: "string" },
        fit_observations:  { type: "array", items: { type: "string" } },
        color_palette:     { type: "array", items: { type: "string" }, description: "5 specific colours that will suit this person based on skin tone + undertone" },
        colors_to_avoid:   { type: "array", items: { type: "string" }, description: "3 colour families to avoid" },
        style_vibe:        { type: "string" },
        confidence_score:  { type: "number" },
      },
      required: ["scan_type","scan_confidence","scan_note","observations","derived_metrics","appearance","body_shape","body_type","fit_observations","color_palette","colors_to_avoid","style_vibe","confidence_score"],
      additionalProperties: false,
    },
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { image } = await req.json();
    if (!image) return new Response(JSON.stringify({ error:"No image provided" }), { status:400, headers:{ ...corsHeaders, "Content-Type":"application/json" } });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const base64Data = image.includes(",") ? image.split(",")[1] : image;
    const mimeMatch  = image.match(/data:(.*?);/);
    const mimeType   = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const imageUrl   = `data:${mimeType};base64,${base64Data}`;
    const headers    = { Authorization:`Bearer ${LOVABLE_API_KEY}`, "Content-Type":"application/json" };

    // Step 1: Validate
    const valRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method:"POST", headers,
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role:"system", content:VALIDATION_PROMPT },
          { role:"user", content:[
            { type:"text", text:"Classify this image for appearance analysis. Be lenient — accept any image where a human is partially visible." },
            { type:"image_url", image_url:{ url:imageUrl } },
          ]},
        ],
        tools:[VALIDATION_SCHEMA],
        tool_choice:{ type:"function", function:{ name:"validate_image" } },
      }),
    });

    let classification = "UPPER_BODY";
    let validationGuidance = "";

    if (valRes.ok) {
      const valData = await valRes.json();
      const valCall = valData.choices?.[0]?.message?.tool_calls?.[0];
      if (valCall?.function?.arguments) {
        const v = JSON.parse(valCall.function.arguments);
        classification = v.classification;
        validationGuidance = v.guidance;
        if (classification === "INVALID") {
          return new Response(JSON.stringify({
            error:"scan_failed",
            message:"We couldn't detect a person in this image.",
            guidance: validationGuidance || "Try a clearer photo with better lighting.",
          }), { status:422, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
        }
      }
    }

    // Step 2: Full analysis
    const depthNote =
      classification === "FULL_BODY"  ? "Full body visible — complete analysis." :
      classification === "UPPER_BODY" ? "Upper body only — focus on shoulders, frame, face, skin tone. Set leg metrics to 0." :
      "Very limited — extract face/coloring only. Keep body fields as 'unknown'.";

    const analysisPrompt = `Image classification: ${classification}\n\n${depthNote}\n\nAnalyse this person's complete appearance.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method:"POST", headers,
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role:"system", content:SYSTEM_PROMPT },
          { role:"user", content:[
            { type:"text", text:analysisPrompt },
            { type:"image_url", image_url:{ url:imageUrl } },
          ]},
        ],
        tools:[TOOL_SCHEMA],
        tool_choice:{ type:"function", function:{ name:"body_analysis" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error:"We're busy right now. Try again in a moment." }), { status:429, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error:"AI credits exhausted." }), { status:402, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
      throw new Error("Analysis failed. Please try again.");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) throw new Error("No analysis returned. Try a clearer photo.");

    const analysisResult = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify(analysisResult), { headers:{ ...corsHeaders, "Content-Type":"application/json" } });

  } catch (e) {
    console.error("analyze-body error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Something went wrong." }), { status:500, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
  }
});
