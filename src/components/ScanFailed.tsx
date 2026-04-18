import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

const TIPS = [
  { icon:"◻", text:"Full or upper body visible — torso at minimum" },
  { icon:"◈", text:"Step back slightly from the camera" },
  { icon:"◉", text:"Good, even lighting on your face and body" },
  { icon:"◎", text:"Clean background helps the scanner" },
];

const ScanFailed = ({ message, guidance, onRetry }: { message:string; guidance:string; onRetry:()=>void }) => (
  <div style={{ minHeight:"100dvh", background:"var(--d-bg)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"0 28px", position:"relative" }}>

    <div style={{ position:"absolute", top:"30%", left:"50%", transform:"translate(-50%,-50%)", width:"60vw", height:"60vw", borderRadius:"50%", background:"radial-gradient(circle, rgba(192,57,43,0.04) 0%, transparent 70%)", pointerEvents:"none" }} />

    <motion.div
      initial={{ opacity:0, y:20 }}
      animate={{ opacity:1, y:0 }}
      transition={{ duration:0.7, ease:[0.16,1,0.3,1] }}
      style={{ width:"100%", maxWidth:360, display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center" }}
    >
      {/* Error indicator */}
      <motion.div
        initial={{ scale:0 }}
        animate={{ scale:1 }}
        transition={{ delay:0.15, duration:0.6, ease:[0.34,1.56,0.64,1] }}
        style={{ width:56, height:56, borderRadius:"50%", border:"1px solid rgba(192,57,43,0.2)", background:"rgba(192,57,43,0.04)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:24 }}
      >
        <div style={{ width:18, height:18, borderRadius:"50%", background:"rgba(192,57,43,0.7)" }} />
      </motion.div>

      <p className="text-label" style={{ color:"var(--d-red)", marginBottom:8 }}>SCAN FAILED</p>

      <h2 className="slam-text" style={{ fontSize:"clamp(1.6rem,7vw,2.2rem)", marginBottom:12 }}>
        {message || "COULDN'T READ YOUR IMAGE"}
      </h2>

      <p style={{ fontSize:"0.85rem", color:"var(--d-ink-3)", lineHeight:1.6, marginBottom:32 }}>
        {guidance || "Try stepping back for a clearer view with better lighting."}
      </p>

      {/* Tips */}
      <div style={{ width:"100%", display:"flex", flexDirection:"column", gap:8, marginBottom:32 }}>
        {TIPS.map((tip, i) => (
          <motion.div
            key={i}
            initial={{ opacity:0, x:-10 }}
            animate={{ opacity:1, x:0 }}
            transition={{ delay:0.4 + i * 0.07, duration:0.4 }}
            style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 16px", borderRadius:12, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)", textAlign:"left" }}
          >
            <span style={{ fontSize:"0.9rem", color:"var(--d-ink-4)", flexShrink:0 }}>{tip.icon}</span>
            <p style={{ fontSize:"0.79rem", color:"var(--d-ink-2)", lineHeight:1.4 }}>{tip.text}</p>
          </motion.div>
        ))}
      </div>

      <motion.button
        initial={{ opacity:0, y:10 }}
        animate={{ opacity:1, y:0 }}
        transition={{ delay:0.7 }}
        whileTap={{ scale:0.96 }}
        onClick={onRetry}
        style={{ width:"100%", height:52, borderRadius:14, background:"var(--d-ink)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}
      >
        <RotateCcw size={15} color="var(--d-bg)" />
        <span style={{ fontFamily:"'Bebas Neue'", fontSize:"1rem", letterSpacing:"0.12em", color:"var(--d-bg)" }}>TRY AGAIN</span>
      </motion.button>
    </motion.div>
  </div>
);

export default ScanFailed;
