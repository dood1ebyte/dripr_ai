import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const PHASES = [
  { label:"APPLYING COLOUR THEORY",  sub:"Matching palette to your complexion" },
  { label:"CHECKING PROPORTIONS",    sub:"Silhouette logic against your frame" },
  { label:"READING WEATHER",         sub:"Mumbai conditions accounted for" },
  { label:"CONSIDERING OCCASION",    sub:"Formality & context calibration" },
  { label:"COMPOSING YOUR LOOK",     sub:"Assembling the final outfit" },
];

const TICKERS = [
  "SKIN_TONE :: COLOUR_MATCHING",
  "FACE_SHAPE :: NECKLINE_LOGIC",
  "PROPORTIONS :: VERIFIED",
  "WEATHER :: FACTORED",
  "OCCASION :: LOCKED",
  "LOOK :: COMPOSING",
];

const OutfitLoading = () => {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [tick, setTick]         = useState(0);

  useEffect(() => {
    const iv = setInterval(() => setPhaseIdx(p => Math.min(p + 1, PHASES.length - 1)), 1800);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const target = ((phaseIdx + 1) / PHASES.length) * 100;
    const iv = setInterval(() => setProgress(p => {
      const n = p + (target - p) * 0.06;
      return Math.abs(n - target) < 0.5 ? target : n;
    }), 30);
    return () => clearInterval(iv);
  }, [phaseIdx]);

  useEffect(() => {
    const iv = setInterval(() => setTick(t => (t + 1) % TICKERS.length), 700);
    return () => clearInterval(iv);
  }, []);

  const SLOTS = ["TOP","BOTTOM","FOOTWEAR"];

  return (
    <div style={{ position:"fixed", inset:0, background:"var(--d-bg)", zIndex:40, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", overflow:"hidden" }}>

      {/* Warm ambient */}
      <div style={{ position:"absolute", top:"40%", left:"50%", transform:"translate(-50%,-50%)", width:"60vw", height:"60vw", borderRadius:"50%", background:"radial-gradient(circle, rgba(184,151,90,0.05) 0%, transparent 70%)", pointerEvents:"none" }} />

      {/* Assembling slots */}
      <div style={{ display:"flex", flexDirection:"column", gap:14, marginBottom:48, width:"100%", maxWidth:260, padding:"0 24px" }}>
        {SLOTS.map((slot, i) => {
          const filled = i <= phaseIdx;
          return (
            <motion.div
              key={slot}
              initial={{ opacity:0, x:-16 }}
              animate={{ opacity:1, x:0 }}
              transition={{ delay:i * 0.12, duration:0.5, ease:[0.16,1,0.3,1] }}
              style={{ display:"flex", gap:14, alignItems:"center" }}
            >
              <motion.div
                animate={{ background: filled ? "var(--d-gold)" : "rgba(0,0,0,0.08)", boxShadow: filled ? "0 0 12px rgba(184,151,90,0.3)" : "none" }}
                transition={{ duration:0.5 }}
                style={{ width:6, height:6, borderRadius:"50%", flexShrink:0 }}
              />
              <motion.div
                animate={{ background: filled ? `linear-gradient(to right, rgba(184,151,90,0.25), transparent)` : "rgba(0,0,0,0.05)" }}
                transition={{ duration:0.5 }}
                style={{ flex:1, height:1 }}
              />
              <span className="text-label" style={{ color: filled ? "var(--d-ink-2)" : "var(--d-ink-4)", minWidth:60, textAlign:"right" }}>{slot}</span>
            </motion.div>
          );
        })}
      </div>

      {/* Phase */}
      <div style={{ textAlign:"center", marginBottom:28 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={phaseIdx}
            initial={{ opacity:0, y:10 }}
            animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:-8 }}
            transition={{ duration:0.4, ease:[0.16,1,0.3,1] }}
          >
            <p className="slam-text" style={{ fontSize:"clamp(1.2rem,5vw,1.7rem)", marginBottom:6 }}>{PHASES[phaseIdx].label}</p>
            <p className="text-label">{PHASES[phaseIdx].sub}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Progress */}
      <div style={{ width:160, height:1, background:"var(--d-border-mid)", borderRadius:1, margin:"0 auto 10px", overflow:"hidden" }}>
        <motion.div
          animate={{ width:`${progress}%` }}
          transition={{ duration:0.4 }}
          style={{ height:"100%", background:"var(--d-gold)", borderRadius:1 }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={tick}
          initial={{ opacity:0 }}
          animate={{ opacity:0.45 }}
          exit={{ opacity:0 }}
          transition={{ duration:0.25 }}
          className="font-mono"
          style={{ fontSize:"0.5rem", color:"var(--d-ink-2)", letterSpacing:"0.12em" }}
        >
          {TICKERS[tick]} <span className="animate-blink">_</span>
        </motion.p>
      </AnimatePresence>
    </div>
  );
};

export default OutfitLoading;
