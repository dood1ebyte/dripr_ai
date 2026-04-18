import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Shirt, User } from "lucide-react";

const ITEMS = [
  { path:"/",         icon:Zap,   label:"SCAN"    },
  { path:"/wardrobe", icon:Shirt, label:"WARDROBE" },
  { path:"/profile",  icon:User,  label:"PROFILE"  },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div style={{ position:"fixed", bottom:0, left:0, right:0, zIndex:100, display:"flex", justifyContent:"center", paddingBottom:"max(20px, env(safe-area-inset-bottom))", paddingTop:12, pointerEvents:"none" }}>
      <motion.div
        initial={{ y:80, opacity:0 }}
        animate={{ y:0, opacity:1 }}
        transition={{ delay:0.5, duration:0.8, ease:[0.16,1,0.3,1] }}
        style={{ pointerEvents:"all", display:"flex", gap:2, padding:"4px 5px", background:"rgba(247,244,239,0.92)", backdropFilter:"blur(28px)", WebkitBackdropFilter:"blur(28px)", borderRadius:50, border:"1px solid rgba(0,0,0,0.1)", boxShadow:"0 2px 20px rgba(0,0,0,0.1), 0 0 0 0.5px rgba(0,0,0,0.06)" }}
      >
        {ITEMS.map(({ path, icon:Icon, label }) => {
          const active = location.pathname === path;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              style={{ border:"none", background:"transparent", borderRadius:50, padding:0, cursor:"pointer" }}
            >
              <motion.div
                animate={{
                  background: active ? "var(--d-ink)" : "transparent",
                  paddingLeft: active ? 18 : 12,
                  paddingRight: active ? 18 : 12,
                }}
                transition={{ duration:0.4, ease:[0.16,1,0.3,1] }}
                style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:7, height:40, borderRadius:50, overflow:"hidden", whiteSpace:"nowrap" }}
              >
                <Icon size={14} color={active ? "var(--d-bg)" : "rgba(28,25,18,0.35)"} style={{ flexShrink:0, transition:"color 0.3s" }} />
                <AnimatePresence>
                  {active && (
                    <motion.span
                      initial={{ width:0, opacity:0 }}
                      animate={{ width:"auto", opacity:1 }}
                      exit={{ width:0, opacity:0 }}
                      transition={{ duration:0.35, ease:[0.16,1,0.3,1] }}
                      style={{ overflow:"hidden", whiteSpace:"nowrap", fontFamily:"'Bebas Neue'", fontSize:"0.72rem", letterSpacing:"0.12em", color:"var(--d-bg)" }}
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            </button>
          );
        })}
      </motion.div>
    </div>
  );
};

export default BottomNav;
