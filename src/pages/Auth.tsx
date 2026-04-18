import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import { Mail, Lock, User, Eye, EyeOff, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Auth = () => {
  const [isLogin, setIsLogin]           = useState(true);
  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [name, setName]                 = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]           = useState(false);
  const navigate                        = useNavigate();

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/");
      } else {
        const { error } = await supabase.auth.signUp({ email, password, options:{ data:{ full_name:name }, emailRedirectTo:window.location.origin } });
        if (error) throw error;
        toast.success("Check your email to verify your account.");
      }
    } catch (err: any) {
      toast.error(err.message || "Authentication failed");
    } finally { setLoading(false); }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri:window.location.origin });
      if (result.error) { toast.error("Google sign-in failed."); return; }
      if (result.redirected) return;
      navigate("/");
    } catch {
      toast.error("Google sign-in failed");
    } finally { setLoading(false); }
  };

  const inputStyle: React.CSSProperties = {
    width:"100%", height:48, borderRadius:12,
    background:"rgba(255,255,255,0.6)", border:"1px solid var(--d-border-mid)",
    color:"var(--d-ink)", fontFamily:"Outfit", fontSize:"0.9rem",
    paddingLeft:42, paddingRight:16, outline:"none",
  };

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", position:"relative", overflow:"hidden" }}>

      {/* Paper lines */}
      <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0.02, pointerEvents:"none" }}>
        {Array.from({ length:14 }).map((_,i) => (
          <line key={i} x1="0" y1={`${(i+1) * 7.14}%`} x2="100%" y2={`${(i+1) * 7.14}%`} stroke="var(--d-ink)" strokeWidth="1" />
        ))}
      </svg>

      <motion.div
        initial={{ opacity:0, y:28 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.8, ease:[0.16,1,0.3,1] }}
        style={{ width:"100%", maxWidth:360, position:"relative", zIndex:10 }}
      >
        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:44 }}>
          <motion.div
            initial={{ opacity:0, y:-10 }}
            animate={{ opacity:1, y:0 }}
            transition={{ duration:0.8, delay:0.1 }}
          >
            <p className="slam-text" style={{ fontSize:"3.2rem", letterSpacing:"0.22em", marginBottom:8 }}>DRIPR</p>
            <p className="text-label" style={{ color:"var(--d-ink-3)" }}>AI APPEARANCE INTELLIGENCE</p>
          </motion.div>
          {/* Thin rule */}
          <div style={{ height:1, background:"var(--d-border)", margin:"20px 0 0" }} />
        </div>

        {/* Mode tabs */}
        <div style={{ display:"flex", gap:0, borderRadius:12, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border)", padding:3, marginBottom:22 }}>
          {["Sign In","Create Account"].map((label, i) => {
            const active = (i === 0) === isLogin;
            return (
              <button key={label} onClick={() => setIsLogin(i === 0)} style={{ flex:1, height:36, borderRadius:9, border:"none", cursor:"pointer", background: active ? "var(--d-ink)" : "transparent", transition:"all 0.3s var(--ease-expo)" }}>
                <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.78rem", letterSpacing:"0.1em", color: active ? "var(--d-bg)" : "var(--d-ink-3)" }}>{label.toUpperCase()}</span>
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleEmailAuth} style={{ display:"flex", flexDirection:"column", gap:9, marginBottom:14 }}>
          <AnimatePresence>
            {!isLogin && (
              <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:48 }} exit={{ opacity:0, height:0 }} style={{ position:"relative", overflow:"hidden" }}>
                <User size={14} color="var(--d-ink-4)" style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)" }} />
                <input placeholder="Full name" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
              </motion.div>
            )}
          </AnimatePresence>
          <div style={{ position:"relative" }}>
            <Mail size={14} color="var(--d-ink-4)" style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)" }} />
            <input type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle} />
          </div>
          <div style={{ position:"relative" }}>
            <Lock size={14} color="var(--d-ink-4)" style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)" }} />
            <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} style={{ ...inputStyle, paddingRight:42 }} />
            <button type="button" onClick={() => setShowPassword(s => !s)} style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", padding:4 }}>
              {showPassword ? <EyeOff size={14} color="var(--d-ink-4)" /> : <Eye size={14} color="var(--d-ink-4)" />}
            </button>
          </div>
          <motion.button
            type="submit" whileTap={{ scale:0.97 }} disabled={loading}
            style={{ width:"100%", height:50, borderRadius:12, background:"var(--d-ink)", border:"none", cursor:loading ? "wait" : "pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginTop:3, opacity: loading ? 0.7 : 1 }}
          >
            <span style={{ fontFamily:"'Bebas Neue'", fontSize:"1rem", letterSpacing:"0.14em", color:"var(--d-bg)" }}>{loading ? "PLEASE WAIT" : isLogin ? "SIGN IN" : "CREATE ACCOUNT"}</span>
            {!loading && <ArrowRight size={14} color="var(--d-bg)" />}
          </motion.button>
        </form>

        {/* Divider */}
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
          <div style={{ flex:1, height:1, background:"var(--d-border)" }} />
          <span className="text-label" style={{ fontSize:"0.5rem" }}>OR</span>
          <div style={{ flex:1, height:1, background:"var(--d-border)" }} />
        </div>

        {/* Google */}
        <motion.button
          whileTap={{ scale:0.97 }} onClick={handleGoogle} disabled={loading}
          style={{ width:"100%", height:48, borderRadius:12, background:"rgba(255,255,255,0.6)", border:"1px solid var(--d-border-mid)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.85rem", letterSpacing:"0.1em", color:"var(--d-ink-2)" }}>CONTINUE WITH GOOGLE</span>
        </motion.button>
      </motion.div>
    </div>
  );
};

export default Auth;
