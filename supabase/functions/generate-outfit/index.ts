import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function fetchWeather(): Promise<{ temp: number; humidity: number; condition: string }> {
  try {
    const res  = await fetch("https://api.open-meteo.com/v1/forecast?latitude=19.076&longitude=72.8777&current=temperature_2m,relative_humidity_2m,weather_code");
    const data = await res.json();
    const cur  = data.current;
    return { temp:cur.temperature_2m, humidity:cur.relative_humidity_2m, condition:weatherCodeToText(cur.weather_code) };
  } catch {
    return { temp:32, humidity:70, condition:"partly cloudy" };
  }
}

function weatherCodeToText(code: number): string {
  if (code <= 1) return "clear"; if (code <= 3) return "partly cloudy"; if (code <= 48) return "foggy";
  if (code <= 67) return "rainy"; if (code <= 77) return "snowy"; if (code <= 82) return "rainy";
  if (code <= 86) return "snowy"; if (code <= 99) return "stormy"; return "unclear";
}

function summariseWeather(temp: number, humidity: number, condition: string): string {
  const p: string[] = [];
  if (temp >= 35) p.push("very hot"); else if (temp >= 28) p.push("warm"); else if (temp >= 20) p.push("mild"); else p.push("cool");
  if (humidity > 72) p.push("humid");
  if (condition === "rainy" || condition === "stormy") p.push("rainy");
  return p.join(" and ");
}

const TOOL_SCHEMA = {
  type: "function" as const,
  function: {
    name: "outfit_recommendation",
    description: "Return a DRIPR outfit recommendation",
    parameters: {
      type: "object",
      properties: {
        headline_look: { type:"string", description:"Sharp one-line statement about the look" },
        outfit: {
          type:"object",
          properties: {
            top:      { type:"string" },
            bottom:   { type:"string" },
            footwear: { type:"string" },
            accessory:{ type:"string", description:"One optional accessory to complete the look" },
          },
          required:["top","bottom","footwear","accessory"],
        },
        why_this_works:  { type:"string", description:"Tie directly to their specific body shape, skin tone, and proportions" },
        color_story:     { type:"string", description:"2-3 sentence explanation of the colour choices based on their skin tone and undertone" },
        from_wardrobe: {
          type:"array",
          items: {
            type:"object",
            properties: {
              item_id:          { type:"string" },
              item_description: { type:"string" },
              slot:             { type:"string", enum:["top","bottom","footwear"] },
            },
            required:["item_id","item_description","slot"],
          },
        },
        missing_items:    { type:"array", items:{ type:"string" } },
        avoid:            { type:"array", items:{ type:"string" } },
        tip:              { type:"string", description:"One high-impact small detail change" },
        bold_upgrade:     { type:"string" },
        weather_summary:  { type:"string" },
        style_breakdown: {
          type:"object",
          properties: {
            fits:    { type:"array", items:{ type:"string" } },
            colors:  { type:"array", items:{ type:"string" } },
            fabrics: { type:"array", items:{ type:"string" } },
            footwear:{ type:"array", items:{ type:"string" } },
          },
          required:["fits","colors","fabrics","footwear"],
        },
      },
      required:["headline_look","outfit","why_this_works","color_story","from_wardrobe","missing_items","avoid","tip","bold_upgrade","weather_summary","style_breakdown"],
      additionalProperties:false,
    },
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { body_analysis, occasion, wardrobe_items } = await req.json();
    if (!body_analysis || !occasion) return new Response(JSON.stringify({ error:"Missing body_analysis or occasion" }), { status:400, headers:{ ...corsHeaders, "Content-Type":"application/json" } });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const weather     = await fetchWeather();
    const weatherSum  = summariseWeather(weather.temp, weather.humidity, weather.condition);
    const hasWardrobe = Array.isArray(wardrobe_items) && wardrobe_items.length > 0;
    const appearance  = body_analysis.appearance || {};
    const skinTone    = appearance.skin_tone || "unknown";
    const undertone   = appearance.undertone || "unknown";
    const faceShape   = appearance.face_shape || "unknown";
    const colorPalette = body_analysis.color_palette || [];

    const wardrobeSection = hasWardrobe
      ? `\nUSER'S WARDROBE:\n${JSON.stringify(wardrobe_items, null, 2)}\n\nPrioritise wardrobe items. Reference by id. Put missing items in missing_items.`
      : `\nNo wardrobe saved. Suggest all items. Leave from_wardrobe empty.`;

    const systemPrompt = `You are DRIPR — an elite AI personal stylist.

You generate hyper-personalised outfit recommendations using ALL available data about the person.

INTELLIGENCE HIERARCHY:
1. Skin tone + undertone → drives every colour decision (most important)
2. Face shape → affects collar styles, necklines, accessories
3. Body proportions → drives silhouette and cut choices
4. Occasion → determines formality level
5. Weather → ensures practicality
6. Current trends → 30% weight maximum

RULES:
- Be DECISIVE. One strong look. No hedging.
- Every colour must be justified by their skin tone (${skinTone}, ${undertone} undertone)
- Face shape (${faceShape}) must inform neckline / collar suggestions
- Color palette provided: ${colorPalette.join(", ")}
- why_this_works MUST reference skin tone, face shape, and specific proportions
- color_story must explain WHY these colours work for their specific complexion
- Tone: confident, premium, editorial — like a fashion director speaking
- NO generic advice. Every word should feel written for THIS specific person.`;

    const userPrompt = `FULL APPEARANCE ANALYSIS:
${JSON.stringify(body_analysis, null, 2)}

OCCASION: ${occasion}

WEATHER — MUMBAI:
Temperature: ${weather.temp}°C | Humidity: ${weather.humidity}% | Condition: ${weather.condition}
Summary: ${weatherSum}

CURRENT STYLE DIRECTION (2025-26):
Fits: Relaxed structured, wide-leg tailored, minimal clean lines
Colours: Earth tones, burnt sienna, warm stone, dusty rose, deep forest green
Fabrics: Linen blends, cotton poplin, textured knits, soft suiting
Footwear: Loafers, minimal leather sneakers, platform sandals, clean boots${wardrobeSection}

Generate one decisive, hyper-personalised outfit.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method:"POST",
      headers:{ Authorization:`Bearer ${LOVABLE_API_KEY}`, "Content-Type":"application/json" },
      body: JSON.stringify({
        model:"google/gemini-2.5-flash",
        messages:[
          { role:"system", content:systemPrompt },
          { role:"user",   content:userPrompt },
        ],
        tools:[TOOL_SCHEMA],
        tool_choice:{ type:"function", function:{ name:"outfit_recommendation" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error:"We're busy. Try again in a moment." }), { status:429, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error:"AI credits exhausted." }), { status:402, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
      throw new Error("Couldn't generate your outfit.");
    }

    const data    = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) throw new Error("No outfit result returned.");

    const result = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify(result), { headers:{ ...corsHeaders, "Content-Type":"application/json" } });
  } catch (e) {
    console.error("generate-outfit error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Something went wrong." }), { status:500, headers:{ ...corsHeaders, "Content-Type":"application/json" } });
  }
});
