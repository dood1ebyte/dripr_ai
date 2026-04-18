import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronUp, Sparkles, Eye } from "lucide-react";

interface AppearanceData {
  skin_tone?: string;
  undertone?: string;
  face_shape?: string;
  posture_note?: string;
  has_glasses?: boolean;
  glasses_style?: string;
  accessories?: string[];
  hair_note?: string;
}

interface AnalysisResult {
  scan_type?: string;
  scan_confidence?: string;
  scan_note?: string;
  observations: Record<string, string>;
  derived_metrics: Record<string, string | number>;
  body_shape: string;
  body_type: string;
  fit_observations: string[];
  style_vibe: string;
  confidence_score: number;
  appearance?: AppearanceData;
  color_palette?: string[];
  colors_to_avoid?: string[];
}

interface ResultsScreenProps {
  result: AnalysisResult;
  capturedImage: string | null;
  onReset: () => void;
  onContinue?: () => void;
}

const SHAPE_META: Record<string, { label:string; color:string }> = {
  rectangle:           { label:"Rectangle",          color:"#6A7E8A" },
  triangle:            { label:"Triangle",           color:"#C4A882" },
  "inverted triangle": { label:"Inv. Triangle",      color:"#7A9E8A" },
  oval:                { label:"Oval",               color:"#C48A7A" },
  trapezoid:           { label:"Trapezoid",          color:"#8A7AC4" },
  hourglass:           { label:"Hourglass",          color:"#B8975A" },
  unknown:             { label:"Adaptive",           color:"#B8975A" },
};

const TYPE_META: Record<string, string> = {
  ectomorph:"Lean & Long",
  mesomorph:"Athletic",
  endomorph:"Soft & Full",
  unknown:"Adaptive",
};

const SKIN_SWATCHES: Record<string, string> = {
  "very fair":"#F5E6D8","fair":"#EDD5BF","medium":"#D4A574","olive":"#C49A6C",
  "tan":"#B8835A","deep brown":"#8B5A3C","deep":"#5C3320","unknown":"#D4B896",
};

const CountUp = ({ target, duration=1400 }: { target:number; duration?:number }) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setVal(Math.round((1 - Math.pow(1 - p, 4)) * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target]);
  return <>{val}</>;
};

const ResultsScreen = ({ result, capturedImage, onReset, onContinue }: ResultsScreenProps) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showPhoto, setShowPhoto]     = useState(false);

  const shapeKey  = result.body_shape?.toLowerCase() || "unknown";
  const shapeMeta = SHAPE_META[shapeKey] || SHAPE_META.unknown;
  const typeLabel = TYPE_META[result.body_type?.toLowerCase() || "unknown"] || result.body_type;
  const score     = Math.round((result.confidence_score || 0.8) * 100);
  const app       = result.appearance || {};
  const skinTone  = app.skin_tone || "unknown";
  const skinColor = SKIN_SWATCHES[skinTone] || SKIN_SWATCHES.unknown;

  const confLabel =
    result.scan_confidence === "Full"   ? "Full Body Scan"   :
    result.scan_confidence === "Medium" ? "Upper Body Scan"  : "Partial Scan";

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", position:"relative" }}>

      {/* Subtle warm ambient */}
      <div style={{ position:"fixed", top:0, left:"50%", transform:"translateX(-50%)", width:"70vw", height:"50vh", borderRadius:"50%", background:`radial-gradient(ellipse, ${shapeMeta.color}08 0%, transparent 70%)`, pointerEvents:"none", zIndex:0, transition:"background 1s" }} />

      <div style={{ position:"relative", zIndex:10, paddingTop:52, paddingBottom:20 }}>

        {/* Scan confidence */}
        <motion.div
          initial={{ opacity:0, y:-10 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.1, duration:0.6, ease:[0.16,1,0.3,1] }}
          style={{ textAlign:"center", marginBottom:20 }}
        >
          <span className="text-label" style={{ padding:"4px 14px", borderRadius:50, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border-mid)" }}>{confLabel}</span>
        </motion.div>

        {/* BODY SHAPE — editorial slam */}
        <div style={{ padding:"0 20px", textAlign:"center", marginBottom:24 }}>
          <motion.p className="text-label" initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.15 }} style={{ marginBottom:8 }}>BODY SHAPE</motion.p>
          <motion.h1
            initial={{ opacity:0, y:24, scale:1.1 }}
            animate={{ opacity:1, y:0, scale:1 }}
            transition={{ delay:0.2, duration:0.8, ease:[0.16,1,0.3,1] }}
            className="slam-text"
            style={{ fontSize:"clamp(3.5rem,18vw,6.5rem)", color:"var(--d-ink)", lineHeight:0.88 }}
          >
            {shapeMeta.label.toUpperCase()}
          </motion.h1>
          <motion.div
            initial={{ opacity:0, scaleX:0 }}
            animate={{ opacity:1, scaleX:1 }}
            transition={{ delay:0.5, duration:0.8, ease:[0.16,1,0.3,1] }}
            style={{ height:1.5, background:`linear-gradient(90deg, transparent, ${shapeMeta.color}, transparent)`, margin:"16px auto 0", maxWidth:200 }}
          />
        </div>

        {/* Core stats row */}
        <motion.div
          initial={{ opacity:0, y:20 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.35, duration:0.7, ease:[0.16,1,0.3,1] }}
          style={{ display:"flex", gap:10, padding:"0 20px", marginBottom:16 }}
        >
          {/* Confidence ring */}
          <div style={{ flex:"0 0 auto", width:76, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"14px 0", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
            <div style={{ position:"relative", width:48, height:48 }}>
              <svg width="48" height="48" viewBox="0 0 48 48" style={{ transform:"rotate(-90deg)" }}>
                <circle cx="24" cy="24" r="18" fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth="2" />
                <motion.circle
                  cx="24" cy="24" r="18"
                  fill="none" stroke={shapeMeta.color}
                  strokeWidth="2" strokeLinecap="round"
                  strokeDasharray={113.1}
                  initial={{ strokeDashoffset:113.1 }}
                  animate={{ strokeDashoffset:113.1 * (1 - score/100) }}
                  transition={{ delay:0.6, duration:1.6, ease:[0.34,1,0.64,1] }}
                />
              </svg>
              <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.9rem", color:"var(--d-ink)", letterSpacing:"0.02em" }}>
                  <CountUp target={score} />
                </span>
              </div>
            </div>
            <p className="text-label" style={{ marginTop:5, fontSize:"0.46rem" }}>SCORE</p>
          </div>

          {/* Type + skin tone */}
          <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ flex:1, padding:"12px 14px", borderRadius:12, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
              <p className="text-label" style={{ marginBottom:4 }}>BODY TYPE</p>
              <p style={{ fontFamily:"'Bebas Neue'", fontSize:"1rem", letterSpacing:"0.05em", color:"var(--d-ink)" }}>{typeLabel.toUpperCase()}</p>
            </div>
            {skinTone !== "unknown" && (
              <div style={{ flex:1, padding:"10px 14px", borderRadius:12, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)", display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ width:20, height:20, borderRadius:"50%", background:skinColor, border:"1px solid rgba(0,0,0,0.1)", flexShrink:0 }} />
                <div>
                  <p className="text-label" style={{ marginBottom:2, fontSize:"0.46rem" }}>SKIN TONE</p>
                  <p style={{ fontSize:"0.72rem", color:"var(--d-ink-2)", fontFamily:"Outfit", textTransform:"capitalize" }}>{skinTone}{app.undertone && app.undertone !== "unknown" ? `, ${app.undertone}` : ""}</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Appearance intelligence row */}
        {(app.face_shape || app.has_glasses || (app.accessories && app.accessories.length > 0)) && (
          <motion.div
            initial={{ opacity:0, y:16 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.45, duration:0.6, ease:[0.16,1,0.3,1] }}
            style={{ margin:"0 20px 16px", padding:"14px 16px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
          >
            <p className="text-label" style={{ marginBottom:12 }}>APPEARANCE NOTES</p>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {app.face_shape && app.face_shape !== "unknown" && (
                <span style={{ padding:"4px 10px", borderRadius:50, background:"var(--d-gold-dim)", border:"1px solid var(--d-gold-border)", fontSize:"0.7rem", color:"var(--d-ink-2)", fontFamily:"Outfit", textTransform:"capitalize" }}>
                  {app.face_shape} face
                </span>
              )}
              {app.has_glasses && (
                <span style={{ padding:"4px 10px", borderRadius:50, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border-mid)", fontSize:"0.7rem", color:"var(--d-ink-2)", fontFamily:"Outfit" }}>
                  {app.glasses_style && app.glasses_style !== "none" ? `${app.glasses_style} glasses` : "glasses"}
                </span>
              )}
              {app.accessories?.map((a, i) => (
                <span key={i} style={{ padding:"4px 10px", borderRadius:50, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border-mid)", fontSize:"0.7rem", color:"var(--d-ink-2)", fontFamily:"Outfit" }}>{a}</span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Colour palette */}
        {result.color_palette && result.color_palette.length > 0 && (
          <motion.div
            initial={{ opacity:0, y:16 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.5, duration:0.6 }}
            style={{ margin:"0 20px 16px", padding:"16px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
          >
            <p className="text-label" style={{ marginBottom:12 }}>YOUR COLOUR PALETTE</p>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {result.color_palette.map((c, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 12px", borderRadius:50, background:"rgba(0,0,0,0.03)", border:"1px solid var(--d-border)" }}>
                  <span style={{ fontSize:"0.7rem", color:"var(--d-ink-2)", fontFamily:"Outfit", textTransform:"capitalize" }}>{c}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Style vibe — editorial serif quote */}
        <motion.div
          initial={{ opacity:0, y:16 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.55, duration:0.7, ease:[0.16,1,0.3,1] }}
          style={{ margin:"0 20px 16px", padding:"18px 20px", borderRadius:16, background:"var(--d-ink)", position:"relative", overflow:"hidden" }}
        >
          <p className="text-label" style={{ color:"rgba(247,244,239,0.4)", marginBottom:8 }}>STYLE VIBE</p>
          <p className="editorial-serif" style={{ fontSize:"1rem", color:"var(--d-bg)", lineHeight:1.5 }}>
            "{result.style_vibe}"
          </p>
        </motion.div>

        {/* Key insight */}
        {result.fit_observations?.[0] && (
          <motion.div
            initial={{ opacity:0, y:14 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.6, duration:0.6 }}
            style={{ margin:"0 20px 16px", padding:"16px 18px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}
          >
            <p className="text-label" style={{ marginBottom:8 }}>KEY INSIGHT</p>
            <p style={{ fontSize:"0.88rem", color:"var(--d-ink-2)", lineHeight:1.6 }}>{result.fit_observations[0]}</p>
          </motion.div>
        )}

        {/* Photo preview (if available) */}
        {capturedImage && (
          <motion.div
            initial={{ opacity:0, y:12 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay:0.62, duration:0.5 }}
            style={{ margin:"0 20px 14px" }}
          >
            <button
              onClick={() => setShowPhoto(p => !p)}
              style={{ width:"100%", display:"flex", alignItems:"center", gap:8, padding:"10px 16px", borderRadius:12, background:"rgba(0,0,0,0.03)", border:"1px solid var(--d-border)", cursor:"pointer" }}
            >
              <Eye size={13} color="var(--d-ink-3)" />
              <span className="text-label" style={{ flex:1, textAlign:"left" }}>{showPhoto ? "HIDE SCAN PHOTO" : "VIEW SCAN PHOTO"}</span>
              {showPhoto ? <ChevronUp size={12} color="var(--d-ink-3)" /> : <ChevronDown size={12} color="var(--d-ink-3)" />}
            </button>
            <AnimatePresence>
              {showPhoto && (
                <motion.div
                  initial={{ opacity:0, height:0 }}
                  animate={{ opacity:1, height:"auto" }}
                  exit={{ opacity:0, height:0 }}
                  transition={{ duration:0.35 }}
                  style={{ overflow:"hidden", marginTop:8 }}
                >
                  <img src={capturedImage} alt="Scan" style={{ width:"100%", maxHeight:300, objectFit:"cover", objectPosition:"top", borderRadius:14, border:"1px solid var(--d-border)", display:"block" }} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Details toggle */}
        <motion.button
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          transition={{ delay:0.65 }}
          onClick={() => setShowDetails(s => !s)}
          style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, width:"100%", padding:"10px", background:"none", border:"none", cursor:"pointer" }}
        >
          <span className="text-label" style={{ color:"var(--d-ink-3)" }}>{showDetails ? "HIDE" : "SHOW"} FULL ANALYSIS</span>
          {showDetails ? <ChevronUp size={11} color="var(--d-ink-3)" /> : <ChevronDown size={11} color="var(--d-ink-3)" />}
        </motion.button>

        <AnimatePresence>
          {showDetails && (
            <motion.div
              initial={{ opacity:0, height:0 }}
              animate={{ opacity:1, height:"auto" }}
              exit={{ opacity:0, height:0 }}
              transition={{ duration:0.4, ease:[0.16,1,0.3,1] }}
              style={{ overflow:"hidden", padding:"0 20px", display:"flex", flexDirection:"column", gap:10 }}
            >
              {/* Observations */}
              <div style={{ padding:"16px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
                <p className="text-label" style={{ marginBottom:12 }}>BODY OBSERVATIONS</p>
                {Object.entries(result.observations).map(([k, v]) => (
                  <div key={k} style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:16, marginBottom:8 }}>
                    <span style={{ fontSize:"0.75rem", color:"var(--d-ink-3)", textTransform:"capitalize" }}>{k.replace(/_/g," ")}</span>
                    <span style={{ fontSize:"0.75rem", color:"var(--d-ink-2)", textAlign:"right", flex:1 }}>{v}</span>
                  </div>
                ))}
              </div>

              {/* Metrics */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {Object.entries(result.derived_metrics).map(([k, v]) => (
                  <div key={k} style={{ padding:"12px", borderRadius:12, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
                    <p className="text-label" style={{ fontSize:"0.45rem", marginBottom:5 }}>{k.replace(/_/g," ")}</p>
                    <p style={{ fontFamily:"'Space Mono'", fontSize:"0.8rem", color: v === 0 ? "var(--d-ink-4)" : "var(--d-gold)" }}>
                      {v === 0 ? "—" : String(v)}
                    </p>
                  </div>
                ))}
              </div>

              {/* All fit observations */}
              {result.fit_observations.length > 1 && (
                <div style={{ padding:"16px", borderRadius:16, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
                  <p className="text-label" style={{ marginBottom:12 }}>FIT NOTES</p>
                  {result.fit_observations.map((o, i) => (
                    <div key={i} style={{ display:"flex", gap:10, marginBottom:8, alignItems:"flex-start" }}>
                      <div style={{ width:4, height:4, borderRadius:"50%", background:"var(--d-gold)", flexShrink:0, marginTop:6 }} />
                      <p style={{ fontSize:"0.82rem", color:"var(--d-ink-2)", lineHeight:1.5 }}>{o}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Colors to avoid */}
              {result.colors_to_avoid && result.colors_to_avoid.length > 0 && (
                <div style={{ padding:"16px", borderRadius:16, background:"rgba(0,0,0,0.02)", border:"1px solid var(--d-border)" }}>
                  <p className="text-label" style={{ marginBottom:10 }}>COLOURS TO AVOID</p>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                    {result.colors_to_avoid.map((c, i) => (
                      <span key={i} style={{ padding:"4px 10px", borderRadius:50, background:"rgba(192,57,43,0.06)", border:"1px solid rgba(192,57,43,0.18)", fontSize:"0.7rem", color:"var(--d-red)", fontFamily:"Outfit", textTransform:"capitalize" }}>{c}</span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* CTAs */}
        <motion.div
          initial={{ opacity:0, y:20 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.7, duration:0.6 }}
          style={{ display:"flex", flexDirection:"column", gap:10, padding:"16px 20px 120px" }}
        >
          {onContinue && (
            <motion.button
              whileTap={{ scale:0.97 }}
              onClick={onContinue}
              style={{ width:"100%", height:54, borderRadius:14, background:"var(--d-ink)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}
            >
              <Sparkles size={15} color="var(--d-bg)" />
              <span style={{ fontFamily:"'Bebas Neue'", fontSize:"1.1rem", letterSpacing:"0.12em", color:"var(--d-bg)" }}>GET YOUR LOOK</span>
              <ArrowRight size={15} color="var(--d-bg)" />
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale:0.97 }}
            onClick={onReset}
            style={{ width:"100%", height:44, borderRadius:12, background:"transparent", border:"1px solid var(--d-border-mid)", cursor:"pointer" }}
          >
            <span className="text-label" style={{ color:"var(--d-ink-3)" }}>SCAN AGAIN</span>
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
};

export default ResultsScreen;
