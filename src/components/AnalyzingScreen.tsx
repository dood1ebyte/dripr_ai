import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const PHASES = [
  { label:"MAPPING PROPORTIONS",     sub:"Shoulder · waist · hip ratios" },
  { label:"READING COMPLEXION",      sub:"Skin tone · undertone analysis" },
  { label:"ANALYSING FACE SHAPE",    sub:"Oval · square · round detection" },
  { label:"READING POSTURE",         sub:"Frame and stance evaluation" },
  { label:"NOTING ACCESSORIES",      sub:"Glasses · jewellery · styling" },
  { label:"BUILDING YOUR PROFILE",   sub:"Compiling intelligence" },
];

const STREAMS = [
  "SHOULDER_WIDTH :: READING",
  "SKIN_TONE :: DETECTING",
  "FACE_SHAPE :: CLASSIFYING",
  "WAIST_RATIO :: COMPUTING",
  "UNDERTONE :: WARM/COOL/NEUTRAL",
  "POSTURE :: EVALUATING",
  "ACCESSORIES :: SCANNING",
  "COLOUR_PALETTE :: GENERATING",
  "FIT_PROFILE :: BUILDING",
];

const AnalyzingScreen = () => {
  const [phaseIdx, setPhaseIdx]     = useState(0);
  const [progress, setProgress]     = useState(0);
  const [streamLines, setStreamLines] = useState<string[]>([]);

  useEffect(() => {
    const iv = setInterval(() => setPhaseIdx(i => Math.min(i + 1, PHASES.length - 1)), 1600);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const target = ((phaseIdx + 1) / PHASES.length) * 100;
    const iv = setInterval(() => setProgress(p => {
      const n = p + (target - p) * 0.07;
      return Math.abs(n - target) < 0.4 ? target : n;
    }), 30);
    return () => clearInterval(iv);
  }, [phaseIdx]);

  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      if (i < STREAMS.length) { setStreamLines(prev => [...prev.slice(-4), STREAMS[i]]); i++; }
    }, 380);
    return () => clearInterval(iv);
  }, []);

  return (
    <div style={{ position:"fixed", inset:0, background:"var(--d-bg)", zIndex:40, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", overflow:"hidden" }}>

      {/* Warm ambient */}
      <div style={{ position:"absolute", top:"40%", left:"50%", transform:"translate(-50%,-50%)", width:"60vw", height:"60vw", borderRadius:"50%", background:"radial-gradient(circle, rgba(184,151,90,0.06) 0%, transparent 70%)", pointerEvents:"none" }} />

      {/* Concentric rings */}
      <div style={{ position:"absolute", top:"42%", left:"50%", transform:"translate(-50%,-50%)" }}>
        <div className="animate-spin-slow" style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", width:200, height:200, borderRadius:"50%", border:"1px solid rgba(0,0,0,0.06)" }}>
          <div style={{ position:"absolute", top:-2, left:"50%", transform:"translateX(-50%)", width:4, height:4, borderRadius:"50%", background:"var(--d-gold)", opacity:0.6 }} />
        </div>
        <div className="animate-spin-reverse" style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", width:140, height:140, borderRadius:"50%", border:"1px solid rgba(0,0,0,0.1)" }}>
          <div style={{ position:"absolute", bottom:-2, left:"50%", transform:"translateX(-50%)", width:4, height:4, borderRadius:"50%", background:"var(--d-gold)", boxShadow:"0 0 6px rgba(184,151,90,0.5)" }} />
        </div>
        <div className="animate-spin-slow" style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", animationDuration:"5s", width:88, height:88, borderRadius:"50%", border:"1px solid rgba(0,0,0,0.14)" }}>
          <div style={{ position:"absolute", top:-2, right:-2, width:4, height:4, borderRadius:"50%", background:"var(--d-ink-2)" }} />
        </div>
        {/* Core */}
        <div className="animate-breathe" style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", width:44, height:44, borderRadius:"50%", background:"rgba(184,151,90,0.08)", border:"1px solid rgba(184,151,90,0.3)", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ width:14, height:14, borderRadius:"50%", background:"var(--d-gold)", boxShadow:"0 0 16px rgba(184,151,90,0.6)" }} />
        </div>
      </div>

      {/* Phase label */}
      <div style={{ position:"relative", zIndex:10, textAlign:"center", marginTop:148 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={phaseIdx}
            initial={{ opacity:0, y:14 }}
            animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:-8 }}
            transition={{ duration:0.45, ease:[0.16,1,0.3,1] }}
          >
            <p className="slam-text" style={{ fontSize:"clamp(1.4rem,6vw,2rem)", marginBottom:6 }}>
              {PHASES[phaseIdx].label}
            </p>
            <p className="text-label">{PHASES[phaseIdx].sub}</p>
          </motion.div>
        </AnimatePresence>

        {/* Progress */}
        <div style={{ width:180, height:1, background:"var(--d-border-mid)", margin:"22px auto 8px", overflow:"hidden", borderRadius:1 }}>
          <motion.div
            animate={{ width:`${progress}%` }}
            transition={{ duration:0.3 }}
            style={{ height:"100%", background:"var(--d-gold)", borderRadius:1 }}
          />
        </div>
        <p className="font-mono" style={{ fontSize:"0.58rem", color:"var(--d-gold)", opacity:0.8 }}>
          {Math.round(progress)}%
        </p>
      </div>

      {/* Data stream */}
      <div style={{ position:"absolute", bottom:110, left:24, right:24, overflow:"hidden", maxHeight:110 }}>
        <AnimatePresence>
          {streamLines.map((line, i) => (
            <motion.p
              key={line + i}
              initial={{ opacity:0, x:-12 }}
              animate={{ opacity: 0.2 + (i / streamLines.length) * 0.5, x:0 }}
              exit={{ opacity:0 }}
              transition={{ duration:0.35 }}
              className="font-mono"
              style={{ fontSize:"0.52rem", color:"var(--d-ink-2)", letterSpacing:"0.1em", marginBottom:4 }}
            >
              {line} <span className="animate-blink">_</span>
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AnalyzingScreen;
