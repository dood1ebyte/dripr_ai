import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { LogOut, Shirt, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const Profile = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [wardrobeCount, setWardrobeCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    supabase.from("wardrobe_items").select("id",{ count:"exact", head:true }).eq("user_id", user.id).then(({ count }) => setWardrobeCount(count || 0));
  }, [user]);

  const handleSignOut = async () => { await signOut(); navigate("/auth"); };

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "User";
  const avatarUrl   = user?.user_metadata?.avatar_url;
  const initials    = displayName.slice(0,2).toUpperCase();

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", position:"relative" }}>
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"var(--d-border)" }} />

      <div style={{ position:"relative", zIndex:10, padding:"52px 20px 120px" }}>

        {/* Avatar section */}
        <motion.div
          initial={{ opacity:0, y:16 }}
          animate={{ opacity:1, y:0 }}
          transition={{ duration:0.7 }}
          style={{ display:"flex", alignItems:"center", gap:16, marginBottom:32, paddingBottom:24, borderBottom:"1px solid var(--d-border)" }}
        >
          <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border-mid)", display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", flexShrink:0 }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} />
            ) : (
              <span style={{ fontFamily:"'Bebas Neue'", fontSize:"1.4rem", color:"var(--d-ink-2)", letterSpacing:"0.1em" }}>{initials}</span>
            )}
          </div>
          <div>
            <h2 className="slam-text" style={{ fontSize:"clamp(1.3rem,5vw,1.8rem)", marginBottom:4 }}>{displayName}</h2>
            <p className="text-label" style={{ color:"var(--d-ink-3)" }}>{user?.email}</p>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity:0, y:14 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay:0.12, duration:0.6 }}
          style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:20 }}
        >
          {[
            { label:"WARDROBE", val:String(wardrobeCount), sub:"pieces" },
            { label:"SCANS",    val:"—",                   sub:"lifetime" },
            { label:"LOOKS",    val:"—",                   sub:"generated" },
          ].map((s, i) => (
            <div key={i} style={{ padding:"14px 10px", borderRadius:14, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)", textAlign:"center" }}>
              <p style={{ fontFamily:"'Bebas Neue'", fontSize:"1.5rem", color:"var(--d-gold)", marginBottom:2 }}>{s.val}</p>
              <p className="text-label" style={{ fontSize:"0.45rem", color:"var(--d-ink-3)", marginBottom:1 }}>{s.label}</p>
              <p style={{ fontSize:"0.6rem", color:"var(--d-ink-4)", fontFamily:"Outfit" }}>{s.sub}</p>
            </div>
          ))}
        </motion.div>

        {/* Navigation items */}
        <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }} style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:24 }}>
          {[
            { icon:Shirt, label:"My Wardrobe", sub:`${wardrobeCount} pieces`, action:() => navigate("/wardrobe") },
          ].map(({ icon:Icon, label, sub, action }, i) => (
            <div key={i} onClick={action} style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 16px", borderRadius:14, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)", cursor:"pointer" }}>
              <div style={{ width:32, height:32, borderRadius:9, background:"rgba(184,151,90,0.08)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Icon size={14} color="var(--d-gold)" />
              </div>
              <div style={{ flex:1 }}>
                <p style={{ fontSize:"0.85rem", color:"var(--d-ink)", fontFamily:"Outfit", fontWeight:500 }}>{label}</p>
                <p className="text-label" style={{ fontSize:"0.46rem", color:"var(--d-ink-4)", marginTop:2 }}>{sub}</p>
              </div>
              <ChevronRight size={14} color="var(--d-ink-4)" />
            </div>
          ))}
        </motion.div>

        <motion.button
          initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.3 }}
          whileTap={{ scale:0.97 }} onClick={handleSignOut}
          style={{ width:"100%", height:48, borderRadius:12, background:"rgba(192,57,43,0.05)", border:"1px solid rgba(192,57,43,0.18)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}
        >
          <LogOut size={14} color="var(--d-red)" />
          <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.9rem", letterSpacing:"0.12em", color:"var(--d-red)" }}>SIGN OUT</span>
        </motion.button>
      </div>
    </div>
  );
};

export default Profile;
