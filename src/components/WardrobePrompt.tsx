import { motion } from "framer-motion";
import { Shirt, ArrowRight, Zap, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface WardrobePromptProps {
  hasWardrobe: boolean;
  onUseWardrobe: () => void;
  onSkip: () => void;
}

const WardrobePrompt = ({ hasWardrobe, onUseWardrobe, onSkip }: WardrobePromptProps) => {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"0 24px", position:"relative", overflow:"hidden" }}>

      {/* Thin top rule */}
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"var(--d-border)" }} />

      {/* Background texture lines */}
      <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0.025, pointerEvents:"none" }}>
        {Array.from({ length:6 }).map((_,i) => (
          <line key={i} x1={`${(i+1)*16.67}%`} y1="0" x2={`${(i+1)*16.67}%`} y2="100%" stroke="var(--d-ink)" strokeWidth="1" />
        ))}
      </svg>

      <motion.div
        initial={{ opacity:0, y:24 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.8, ease:[0.16,1,0.3,1] }}
        style={{ width:"100%", maxWidth:380 }}
      >
        {/* Step indicator */}
        <motion.p
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          transition={{ delay:0.2 }}
          className="text-label"
          style={{ textAlign:"center", marginBottom:20 }}
        >
          STEP 03 OF 03
        </motion.p>

        {/* Heading */}
        <motion.h2
          initial={{ opacity:0, y:16 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.25, duration:0.7, ease:[0.16,1,0.3,1] }}
          className="slam-text"
          style={{ fontSize:"clamp(2rem,10vw,3.2rem)", textAlign:"center", marginBottom:12, lineHeight:0.95 }}
        >
          USE YOUR<br/>WARDROBE?
        </motion.h2>

        <motion.p
          initial={{ opacity:0 }}
          animate={{ opacity:1 }}
          transition={{ delay:0.4 }}
          style={{ fontSize:"0.85rem", color:"var(--d-ink-3)", textAlign:"center", lineHeight:1.6, marginBottom:36 }}
        >
          {hasWardrobe
            ? "We'll build your look using items you already own."
            : "Your wardrobe is empty. Add items to get personalised picks, or generate a look with new suggestions."}
        </motion.p>

        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>

          {/* Use wardrobe — only if items exist */}
          {hasWardrobe ? (
            <motion.button
              initial={{ opacity:0, y:16 }}
              animate={{ opacity:1, y:0 }}
              transition={{ delay:0.45, duration:0.6 }}
              whileTap={{ scale:0.97 }}
              onClick={onUseWardrobe}
              style={{ width:"100%", height:58, borderRadius:14, background:"var(--d-ink)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 24px" }}
            >
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <Shirt size={17} color="var(--d-bg)" />
                <span style={{ fontFamily:"'Bebas Neue'", fontSize:"1rem", letterSpacing:"0.1em", color:"var(--d-bg)" }}>USE MY WARDROBE</span>
              </div>
              <ArrowRight size={15} color="var(--d-bg)" />
            </motion.button>
          ) : (
            /* Empty wardrobe state */
            <motion.div
              initial={{ opacity:0, y:14 }}
              animate={{ opacity:1, y:0 }}
              transition={{ delay:0.45, duration:0.6 }}
              style={{ width:"100%", padding:"16px 20px", borderRadius:14, background:"rgba(0,0,0,0.03)", border:"1px solid var(--d-border-mid)" }}
            >
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                <Shirt size={15} color="var(--d-ink-4)" />
                <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.9rem", letterSpacing:"0.1em", color:"var(--d-ink-4)" }}>WARDROBE EMPTY</span>
              </div>
              <p style={{ fontSize:"0.75rem", color:"var(--d-ink-3)", lineHeight:1.5, marginBottom:12 }}>
                Add pieces to your wardrobe to get outfit ideas built around what you own.
              </p>
              <button
                onClick={() => navigate("/wardrobe")}
                style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 16px", borderRadius:50, background:"transparent", border:"1px solid var(--d-border-mid)", cursor:"pointer" }}
              >
                <Plus size={12} color="var(--d-gold)" />
                <span className="text-label" style={{ color:"var(--d-gold)" }}>ADD ITEMS TO WARDROBE</span>
              </button>
            </motion.div>
          )}

          {/* Generate without wardrobe */}
          <motion.button
            initial={{ opacity:0, y:14 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay: hasWardrobe ? 0.52 : 0.45, duration:0.6 }}
            whileTap={{ scale:0.97 }}
            onClick={onSkip}
            style={{ width:"100%", height:58, borderRadius:14, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border-mid)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 24px" }}
          >
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <Zap size={15} color="var(--d-ink-2)" />
              <span style={{ fontFamily:"'Bebas Neue'", fontSize:"1rem", letterSpacing:"0.1em", color:"var(--d-ink-2)" }}>
                {hasWardrobe ? "SUGGEST FRESH PIECES" : "GENERATE LOOK ANYWAY"}
              </span>
            </div>
            <ArrowRight size={14} color="var(--d-ink-3)" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};

export default WardrobePrompt;
