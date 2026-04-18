import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Shirt, AlertTriangle, Sparkles, Cloud, ChevronDown, ChevronUp, Share2, Palette } from "lucide-react";

interface OutfitData {
  headline_look?: string;
  outfit: { top: string; bottom: string; footwear: string; accessory?: string };
  why_this_works?: string;
  color_story?: string;
  from_wardrobe?: Array<{ item_id:string; item_description:string; slot:string }>;
  missing_items?: string[];
  avoid: string[];
  tip: string;
  bold_upgrade: string;
  weather_summary: string;
  style_breakdown?: { fits:string[]; colors:string[]; fabrics:string[]; footwear:string[] };
  // legacy compat
  trend_summary?: { fits:string[]; colors:string[]; fabrics:string[]; footwear:string[] };
}

interface OutfitResultsProps {
  data: OutfitData;
  occasion: string;
  capturedImage: string | null;
  onReset: () => void;
}

const SLOTS = [
  { key:"top"      as const, label:"Top"     },
  { key:"bottom"   as const, label:"Bottom"  },
  { key:"footwear" as const, label:"Footwear"},
];

const LookBoard = ({ data, capturedImage }: { data: OutfitData; capturedImage: string | null }) => {
  return (
    <div style={{ margin:"0 20px 16px", borderRadius:20, overflow:"hidden", border:"1px solid var(--d-border)", background:"rgba(255,255,255,0.5)" }}>
      {/* Header label */}
      <div style={{ padding:"14px 18px 0", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <p className="text-label">LOOK BOARD</p>
        {data.weather_summary && (
          <span style={{ display:"flex", alignItems:"center", gap:5 }} className="text-label">
            <Cloud size={9} />{data.weather_summary}
          </span>
        )}
      </div>

      {/* Editorial layout — photo + outfit slots */}
      <div style={{ display:"flex", gap:0, padding:"12px 16px 16px" }}>
        {/* User photo (left, tall) */}
        {capturedImage && (
          <div style={{ width:90, flexShrink:0, borderRadius:12, overflow:"hidden", marginRight:12, border:"1px solid var(--d-border)" }}>
            <img
              src={capturedImage}
              alt="You"
              style={{ width:"100%", height:160, objectFit:"cover", objectPosition:"top center", display:"block", filter:"brightness(0.97) contrast(1.03)" }}
            />
          </div>
        )}

        {/* Outfit slots (right) */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8 }}>
          {SLOTS.map((slot, i) => {
            const fromWardrobe = data.from_wardrobe?.find(w => w.slot === slot.key);
            return (
              <motion.div
                key={slot.key}
                initial={{ opacity:0, x:20 }}
                animate={{ opacity:1, x:0 }}
                transition={{ delay:0.2 + i * 0.1, duration:0.5, ease:[0.16,1,0.3,1] }}
                style={{ padding:"10px 12px", borderRadius:10, background:"white", border:"1px solid var(--d-border)", position:"relative", overflow:"hidden" }}
              >
                {fromWardrobe && (
                  <div style={{ position:"absolute", top:6, right:6, width:5, height:5, borderRadius:"50%", background:"var(--d-gold)" }} title="From your wardrobe" />
                )}
                <p className="text-label" style={{ fontSize:"0.44rem", color:"var(--d-ink-4)", marginBottom:3 }}>{slot.label.toUpperCase()}</p>
                <p style={{ fontSize:"0.72rem", color:"var(--d-ink)", lineHeight:1.35, fontFamily:"Outfit", fontWeight:500 }}>
                  {data.outfit[slot.key]}
                </p>
              </motion.div>
            );
          })}
          {/* Accessory slot */}
          {data.outfit.accessory && (
            <motion.div
              initial={{ opacity:0, x:20 }}
              animate={{ opacity:1, x:0 }}
              transition={{ delay:0.5, duration:0.5 }}
              style={{ padding:"10px 12px", borderRadius:10, background:"rgba(184,151,90,0.05)", border:"1px solid var(--d-gold-border)" }}
            >
              <p className="text-label" style={{ fontSize:"0.44rem", color:"var(--d-gold)", marginBottom:3 }}>ACCESSORY</p>
              <p style={{ fontSize:"0.72rem", color:"var(--d-ink-2)", lineHeight:1.35, fontFamily:"Outfit" }}>{data.outfit.accessory}</p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Headline bar */}
      {data.headline_look && (
        <div style={{ padding:"12px 18px", borderTop:"1px solid var(--d-border)", background:"var(--d-ink)" }}>
          <p className="editorial-serif" style={{ fontSize:"0.92rem", color:"var(--d-bg)", lineHeight:1.4 }}>
            "{data.headline_look}"
          </p>
        </div>
      )}
    </div>
  );
};

const OutfitResults = ({ data, occasion, capturedImage, onReset }: OutfitResultsProps) => {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [copied, setCopied]               = useState(false);

  const breakdown = data.style_breakdown || data.trend_summary;

  const handleShare = async () => {
    const text = `DRIPR LOOK\n${data.headline_look || ""}\n\nTop: ${data.outfit.top}\nBottom: ${data.outfit.bottom}\nFootwear: ${data.outfit.footwear}\n\nTip: ${data.tip}`;
    try {
      if (navigator.share) await navigator.share({ title:"My DRIPR Look", text });
      else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* ignore */ }
  };

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", position:"relative" }}>

      <div style={{ padding:"52px 0 120px" }}>

        {/* Header */}
        <motion.div
          initial={{ opacity:0, y:-12 }}
          animate={{ opacity:1, y:0 }}
          transition={{ duration:0.6, ease:[0.16,1,0.3,1] }}
          style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 20px 20px" }}
        >
          <div>
            <p className="text-label" style={{ marginBottom:4 }}>YOUR OUTFIT PLAN</p>
            <p style={{ fontFamily:"'Bebas Neue'", fontSize:"1.5rem", letterSpacing:"0.08em", color:"var(--d-ink)", textTransform:"capitalize" }}>{occasion}</p>
          </div>
          <motion.button
            whileTap={{ scale:0.9 }}
            onClick={handleShare}
            style={{ width:36, height:36, borderRadius:"50%", background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border-mid)", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}
          >
            {copied ? <span style={{ fontSize:"0.55rem", color:"var(--d-gold)" }}>✓</span> : <Share2 size={14} color="var(--d-ink-2)" />}
          </motion.button>
        </motion.div>

        {/* LOOK BOARD — visual output */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1, duration:0.7, ease:[0.16,1,0.3,1] }}>
          <LookBoard data={data} capturedImage={capturedImage} />
        </motion.div>

        {/* Why this works */}
        {data.why_this_works && (
          <motion.div
            initial={{ opacity:0, y:16 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.25, duration:0.6 }}
            style={{ margin:"0 20px 12px", padding:"16px 18px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
          >
            <p className="text-label" style={{ marginBottom:8 }}>WHY THIS WORKS FOR YOU</p>
            <p style={{ fontSize:"0.85rem", color:"var(--d-ink-2)", lineHeight:1.6 }}>{data.why_this_works}</p>
          </motion.div>
        )}

        {/* Colour story */}
        {data.color_story && (
          <motion.div
            initial={{ opacity:0, y:14 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.3, duration:0.6 }}
            style={{ margin:"0 20px 12px", padding:"16px 18px", borderRadius:16, background:"rgba(184,151,90,0.04)", border:"1px solid var(--d-gold-border)" }}
          >
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
              <Palette size={13} color="var(--d-gold)" />
              <p className="text-label" style={{ color:"var(--d-gold)" }}>COLOUR STORY</p>
            </div>
            <p style={{ fontSize:"0.85rem", color:"var(--d-ink-2)", lineHeight:1.6 }}>{data.color_story}</p>
          </motion.div>
        )}

        {/* Wardrobe items used */}
        {data.from_wardrobe && data.from_wardrobe.length > 0 && (
          <motion.div
            initial={{ opacity:0, y:14 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.33, duration:0.6 }}
            style={{ margin:"0 20px 12px", padding:"16px 18px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
          >
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
              <Shirt size={12} color="var(--d-gold)" />
              <p className="text-label">FROM YOUR WARDROBE</p>
            </div>
            {data.from_wardrobe.map((item, i) => (
              <div key={i} style={{ display:"flex", gap:10, marginBottom:6 }}>
                <span style={{ color:"var(--d-gold)", fontSize:"0.7rem" }}>✓</span>
                <p style={{ fontSize:"0.82rem", color:"var(--d-ink-2)" }}>{item.item_description}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Missing items */}
        {data.missing_items && data.missing_items.length > 0 && (
          <motion.div
            initial={{ opacity:0, y:12 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.36, duration:0.5 }}
            style={{ margin:"0 20px 12px", padding:"14px 18px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
          >
            <p className="text-label" style={{ marginBottom:10 }}>IF YOU NEED THEM</p>
            {data.missing_items.map((item, i) => (
              <div key={i} style={{ display:"flex", gap:10, marginBottom:6 }}>
                <span style={{ color:"var(--d-ink-4)", fontSize:"0.8rem" }}>+</span>
                <p style={{ fontSize:"0.82rem", color:"var(--d-ink-2)", lineHeight:1.4 }}>{item}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Avoid */}
        <motion.div
          initial={{ opacity:0, y:12 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.38, duration:0.5 }}
          style={{ margin:"0 20px 12px", padding:"16px 18px", borderRadius:16, background:"rgba(192,57,43,0.03)", border:"1px solid rgba(192,57,43,0.15)" }}
        >
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <AlertTriangle size={12} color="var(--d-red)" />
            <p className="text-label" style={{ color:"var(--d-red)" }}>WHAT TO AVOID</p>
          </div>
          {data.avoid.map((item, i) => (
            <div key={i} style={{ display:"flex", gap:10, marginBottom:6 }}>
              <span style={{ color:"var(--d-red)", fontSize:"0.7rem" }}>✕</span>
              <p style={{ fontSize:"0.82rem", color:"var(--d-ink-2)", lineHeight:1.4 }}>{item}</p>
            </div>
          ))}
        </motion.div>

        {/* Tip */}
        <motion.div
          initial={{ opacity:0, y:12 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.42, duration:0.5 }}
          style={{ margin:"0 20px 12px", padding:"16px 18px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
        >
          <p className="text-label" style={{ marginBottom:8 }}>SHARP TIP</p>
          <p style={{ fontSize:"0.85rem", color:"var(--d-ink-2)", lineHeight:1.6 }}>{data.tip}</p>
        </motion.div>

        {/* Upgrade */}
        <motion.div
          initial={{ opacity:0, y:12 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.46, duration:0.5 }}
          style={{ margin:"0 20px 12px", padding:"18px 20px", borderRadius:16, background:"var(--d-ink)" }}
        >
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <Sparkles size={13} color="rgba(247,244,239,0.5)" />
            <p className="text-label" style={{ color:"rgba(247,244,239,0.4)" }}>ONE UPGRADE</p>
          </div>
          <p style={{ fontSize:"0.88rem", color:"var(--d-bg)", lineHeight:1.6 }}>{data.bold_upgrade}</p>
        </motion.div>

        {/* Style Breakdown — collapsible */}
        {breakdown && (
          <motion.div
            initial={{ opacity:0 }}
            animate={{ opacity:1 }}
            transition={{ delay:0.5 }}
            style={{ margin:"0 20px 12px" }}
          >
            <button
              onClick={() => setShowBreakdown(s => !s)}
              style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"center", gap:8, padding:"10px", background:"none", border:"none", cursor:"pointer" }}
            >
              <span className="text-label" style={{ color:"var(--d-ink-3)" }}>{showBreakdown ? "HIDE" : "SHOW"} STYLE BREAKDOWN</span>
              {showBreakdown ? <ChevronUp size={10} color="var(--d-ink-3)" /> : <ChevronDown size={10} color="var(--d-ink-3)" />}
            </button>

            <AnimatePresence>
              {showBreakdown && (
                <motion.div
                  initial={{ opacity:0, height:0 }}
                  animate={{ opacity:1, height:"auto" }}
                  exit={{ opacity:0, height:0 }}
                  transition={{ duration:0.4, ease:[0.16,1,0.3,1] }}
                  style={{ overflow:"hidden" }}
                >
                  <div style={{ padding:"16px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
                    {Object.entries(breakdown).map(([key, vals]) => (
                      <div key={key} style={{ marginBottom:14 }}>
                        <p className="text-label" style={{ marginBottom:8, textTransform:"capitalize" }}>{key}</p>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                          {(vals as string[]).map((v, i) => (
                            <span key={i} style={{ padding:"4px 10px", borderRadius:50, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border)", fontSize:"0.7rem", color:"var(--d-ink-2)", fontFamily:"Outfit" }}>{v}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Reset */}
        <motion.button
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          transition={{ delay:0.55 }}
          whileTap={{ scale:0.97 }}
          onClick={onReset}
          style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, margin:"4px 20px 0", width:"calc(100% - 40px)", height:46, borderRadius:12, background:"transparent", border:"1px solid var(--d-border-mid)", cursor:"pointer" }}
        >
          <RotateCcw size={13} color="var(--d-ink-3)" />
          <span className="text-label" style={{ color:"var(--d-ink-3)" }}>START OVER</span>
        </motion.button>
      </div>
    </div>
  );
};

export default OutfitResults;
