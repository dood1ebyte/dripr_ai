import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface OccasionSelectProps {
  onSelect: (occasion: string) => void;
}

const OCCASIONS = [
  { id:"casual",  label:"CASUAL",  sub:"Everyday ease & confidence",  glyph:"○", accent:"#C4A882" },
  { id:"office",  label:"OFFICE",  sub:"Professional authority",        glyph:"□", accent:"#7A8EA0" },
  { id:"date",    label:"DATE",    sub:"Effortless attraction",         glyph:"◇", accent:"#B88A8A" },
  { id:"formal",  label:"FORMAL", sub:"Commanding presence",           glyph:"△", accent:"#8A8A7A" },
  { id:"weekend", label:"WEEKEND", sub:"Relaxed exploration",          glyph:"◎", accent:"#7A9E8A" },
  { id:"sport",   label:"SPORT",  sub:"Performance & edge",            glyph:"▷", accent:"#B8975A" },
];

const OccasionSelect = ({ onSelect }: OccasionSelectProps) => {
  const [selected, setSelected]   = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleSelect = (id: string) => {
    setSelected(id);
    setTimeout(() => onSelect(id), 400);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActiveIdx(Math.min(Math.max(idx, 0), OCCASIONS.length - 1));
  };

  const active = OCCASIONS[activeIdx];

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", display:"flex", flexDirection:"column", position:"relative", overflow:"hidden" }}>

      {/* Top rule */}
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"var(--d-border)" }} />

      {/* Per-occasion ambient — very subtle */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeIdx}
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          exit={{ opacity:0 }}
          transition={{ duration:0.8 }}
          style={{ position:"fixed", inset:0, background:`radial-gradient(ellipse 55% 45% at 50% 35%, ${active.accent}06 0%, transparent 70%)`, pointerEvents:"none", zIndex:0 }}
        />
      </AnimatePresence>

      {/* Header */}
      <motion.div
        initial={{ opacity:0, y:-12 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.7, ease:[0.16,1,0.3,1] }}
        style={{ position:"relative", zIndex:10, padding:"48px 24px 16px", textAlign:"center" }}
      >
        <p className="text-label" style={{ marginBottom:10 }}>STEP 02 OF 03 · OCCASION</p>
        <h2 className="slam-text" style={{ fontSize:"clamp(1.8rem,7vw,2.6rem)" }}>WHERE ARE YOU HEADED?</h2>
      </motion.div>

      {/* Horizontal swipe */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{ flex:1, display:"flex", overflowX:"auto", scrollSnapType:"x mandatory", scrollBehavior:"smooth", WebkitOverflowScrolling:"touch", scrollbarWidth:"none", position:"relative", zIndex:10 }}
        className="no-scrollbar"
      >
        {OCCASIONS.map((occ, i) => (
          <motion.div
            key={occ.id}
            initial={{ opacity:0, scale:0.94 }}
            animate={{ opacity:1, scale:1 }}
            transition={{ delay:i * 0.05, duration:0.6, ease:[0.16,1,0.3,1] }}
            onClick={() => handleSelect(occ.id)}
            style={{ minWidth:"100vw", width:"100vw", scrollSnapAlign:"center", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"0 40px", cursor:"pointer", position:"relative" }}
          >
            {/* Index */}
            <p className="font-mono" style={{ position:"absolute", top:12, right:24, fontSize:"0.58rem", color:"var(--d-ink-4)", letterSpacing:"0.1em" }}>
              {String(i+1).padStart(2,"0")}/{String(OCCASIONS.length).padStart(2,"0")}
            </p>

            {/* Floating glyph */}
            <motion.div
              animate={{ y:[0,-6,0], rotate:[0,3,-3,0] }}
              transition={{ duration:7, repeat:Infinity, ease:"easeInOut", delay:i*0.5 }}
              style={{ fontSize:"6rem", opacity:0.04, color:"var(--d-ink)", marginBottom:8, userSelect:"none", fontFamily:"Outfit" }}
            >
              {occ.glyph}
            </motion.div>

            {/* Main label */}
            <motion.h3
              animate={{ color: selected === occ.id ? occ.accent : "var(--d-ink)" }}
              transition={{ duration:0.35 }}
              className="slam-text"
              style={{ fontSize:"clamp(2.8rem,14vw,5rem)", textAlign:"center", lineHeight:0.9, marginBottom:14 }}
            >
              {occ.label}
            </motion.h3>

            <p style={{ fontSize:"0.88rem", color:"var(--d-ink-3)", textAlign:"center", marginBottom:40, fontFamily:"Outfit" }}>
              {occ.sub}
            </p>

            {/* Select pill */}
            <motion.div
              animate={{
                borderColor: selected === occ.id ? occ.accent : "var(--d-border-mid)",
                background:  selected === occ.id ? `${occ.accent}12` : "rgba(0,0,0,0.04)",
              }}
              transition={{ duration:0.3 }}
              style={{ padding:"10px 24px", borderRadius:50, border:"1px solid var(--d-border-mid)", display:"flex", alignItems:"center", gap:8 }}
            >
              <span className="text-label" style={{ color: selected === occ.id ? occ.accent : "var(--d-ink-3)" }}>
                {selected === occ.id ? "SELECTED" : "TAP TO SELECT"}
              </span>
            </motion.div>

            {/* Bottom accent line */}
            <div style={{ position:"absolute", bottom:0, left:0, right:0, height:1.5, background:`linear-gradient(90deg, transparent, ${occ.accent}30, transparent)` }} />
          </motion.div>
        ))}
      </div>

      {/* Dot nav */}
      <div style={{ display:"flex", justifyContent:"center", gap:6, padding:"16px 0 100px", position:"relative", zIndex:10 }}>
        {OCCASIONS.map((occ, i) => (
          <motion.div
            key={i}
            animate={{ width:i === activeIdx ? 20 : 4, background:i === activeIdx ? occ.accent : "var(--d-ink-4)" }}
            transition={{ duration:0.3 }}
            style={{ height:3, borderRadius:2 }}
          />
        ))}
      </div>

      <p className="text-label" style={{ position:"fixed", bottom:88, left:0, right:0, textAlign:"center", pointerEvents:"none", zIndex:10 }}>← SWIPE →</p>
    </div>
  );
};

export default OccasionSelect;
