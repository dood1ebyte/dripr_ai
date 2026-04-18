import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Plus, Trash2, Camera, Upload, X, Loader2, Shirt } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WardrobeItem {
  id: string; type: string; color: string; fit: string;
  style: string; category: string; image_url: string | null;
}

const CATEGORIES = ["all","tops","bottoms","footwear"] as const;

const CAT_ACCENTS: Record<string, string> = {
  all:"var(--d-gold)", tops:"#7A8EA0", bottoms:"#B8975A", footwear:"#8A7A9E",
};

const cardV = {
  initial: { opacity:0, scale:0.92, y:12 },
  animate: { opacity:1, scale:1, y:0, transition:{ duration:0.35, ease:[0.16,1,0.3,1] as const } },
  exit:    { opacity:0, scale:0.92, transition:{ duration:0.2 } },
};

const Wardrobe = () => {
  const { user } = useAuth();
  const [items, setItems]                   = useState<WardrobeItem[]>([]);
  const [loading, setLoading]               = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [adding, setAdding]                 = useState(false);
  const [analyzing, setAnalyzing]           = useState(false);
  const [selected, setSelected]             = useState<string | null>(null);
  const fileInputRef   = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (user) fetchWardrobe(); }, [user]);

  const fetchWardrobe = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.from("wardrobe_items").select("*").eq("user_id", user.id).order("created_at", { ascending:false });
    if (error) toast.error("Couldn't load wardrobe");
    else setItems(data || []);
    setLoading(false);
  };

  const handleImageSelected = async (file: File) => {
    if (!user) return;
    setAnalyzing(true); setAdding(false);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const fileName = `${user.id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("wardrobe-images").upload(fileName, file);
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("wardrobe-images").getPublicUrl(fileName);
      const { data: analysis, error: analysisErr } = await supabase.functions.invoke("analyze-clothing", { body:{ image:base64 } });
      if (analysisErr) throw analysisErr;
      if (analysis?.error) throw new Error(analysis.error);
      const { error: insertErr } = await supabase.from("wardrobe_items").insert({
        user_id:user.id, type:analysis.type, color:analysis.color,
        fit:analysis.fit, style:analysis.style, category:analysis.category,
        image_url:urlData.publicUrl,
      });
      if (insertErr) throw insertErr;
      toast.success(`${analysis.type} added to wardrobe`);
      fetchWardrobe();
    } catch (err: any) {
      toast.error(err.message || "Couldn't add item");
    } finally { setAnalyzing(false); }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageSelected(file);
    e.target.value = "";
  };

  const deleteItem = async (id: string) => {
    setSelected(null);
    const { error } = await supabase.from("wardrobe_items").delete().eq("id", id);
    if (error) toast.error("Couldn't delete item");
    else { setItems(prev => prev.filter(i => i.id !== id)); toast.success("Item removed"); }
  };

  const filtered = activeCategory === "all" ? items : items.filter(i => i.category === activeCategory);
  const selectedItem = items.find(i => i.id === selected);

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)", position:"relative" }}>

      {/* Top rule */}
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"var(--d-border)" }} />

      {/* Header */}
      <motion.div
        initial={{ opacity:0, y:-10 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.6 }}
        style={{ padding:"50px 20px 16px" }}
      >
        <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", marginBottom:16 }}>
          <div>
            <p className="text-label" style={{ marginBottom:5 }}>MY WARDROBE</p>
            <h1 className="slam-text" style={{ fontSize:"clamp(1.8rem,8vw,2.6rem)", lineHeight:0.9 }}>
              {items.length} <span style={{ color:"var(--d-ink-4)", fontSize:"55%" }}>PIECES</span>
            </h1>
          </div>
          <motion.button
            whileTap={{ scale:0.9 }}
            onClick={() => setAdding(true)}
            style={{ width:44, height:44, borderRadius:"50%", background:"var(--d-ink)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}
          >
            <Plus size={18} color="var(--d-bg)" />
          </motion.button>
        </div>

        {/* Category pills */}
        <div style={{ display:"flex", gap:7, overflowX:"auto", paddingBottom:2 }} className="no-scrollbar">
          {CATEGORIES.map(cat => {
            const active = activeCategory === cat;
            const accent = CAT_ACCENTS[cat];
            return (
              <motion.button
                key={cat}
                whileTap={{ scale:0.94 }}
                onClick={() => setActiveCategory(cat)}
                style={{ flexShrink:0, padding:"6px 16px", borderRadius:50, border:`1px solid ${active ? accent : "var(--d-border)"}`, background: active ? `${accent}12` : "rgba(255,255,255,0.4)", cursor:"pointer", transition:"all 0.25s" }}
              >
                <span className="text-label" style={{ color: active ? accent : "var(--d-ink-3)", textTransform:"capitalize" }}>{cat}</span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Analyzing */}
      <AnimatePresence>
        {analyzing && (
          <motion.div
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, background:"rgba(247,244,239,0.95)", zIndex:50, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16 }}
          >
            <div className="animate-spin-slow" style={{ width:48, height:48, borderRadius:"50%", border:"1.5px solid var(--d-border-mid)", borderTopColor:"var(--d-gold)" }} />
            <p className="text-label" style={{ color:"var(--d-ink-2)" }}>ANALYSING CLOTHING</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add modal */}
      <AnimatePresence>
        {adding && !analyzing && (
          <motion.div
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, zIndex:50, display:"flex", alignItems:"flex-end", justifyContent:"center", background:"rgba(0,0,0,0.2)", backdropFilter:"blur(6px)" }}
            onClick={() => setAdding(false)}
          >
            <motion.div
              initial={{ y:120 }} animate={{ y:0 }} exit={{ y:120 }}
              transition={{ type:"spring", stiffness:360, damping:36 }}
              onClick={e => e.stopPropagation()}
              style={{ width:"100%", maxWidth:480, background:"var(--d-bg)", borderTop:"1px solid var(--d-border-mid)", borderRadius:"20px 20px 0 0", padding:"22px 20px 48px" }}
            >
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
                <p className="slam-text" style={{ fontSize:"1.3rem" }}>ADD ITEM</p>
                <button onClick={() => setAdding(false)} style={{ background:"none", border:"none", cursor:"pointer" }}><X size={15} color="var(--d-ink-3)" /></button>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
                <motion.button whileTap={{ scale:0.97 }} onClick={() => cameraInputRef.current?.click()}
                  style={{ width:"100%", height:52, borderRadius:12, background:"var(--d-ink)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", gap:12, padding:"0 20px" }}>
                  <Camera size={16} color="var(--d-bg)" />
                  <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.95rem", letterSpacing:"0.1em", color:"var(--d-bg)" }}>TAKE A PHOTO</span>
                </motion.button>
                <motion.button whileTap={{ scale:0.97 }} onClick={() => fileInputRef.current?.click()}
                  style={{ width:"100%", height:52, borderRadius:12, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border-mid)", cursor:"pointer", display:"flex", alignItems:"center", gap:12, padding:"0 20px" }}>
                  <Upload size={14} color="var(--d-ink-2)" />
                  <span style={{ fontFamily:"'Bebas Neue'", fontSize:"0.95rem", letterSpacing:"0.1em", color:"var(--d-ink-2)" }}>UPLOAD FROM GALLERY</span>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Item detail sheet */}
      <AnimatePresence>
        {selected && selectedItem && (
          <motion.div
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, zIndex:50, display:"flex", alignItems:"flex-end", justifyContent:"center", background:"rgba(0,0,0,0.15)", backdropFilter:"blur(6px)" }}
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ y:100 }} animate={{ y:0 }} exit={{ y:100 }}
              transition={{ type:"spring", stiffness:360, damping:36 }}
              onClick={e => e.stopPropagation()}
              style={{ width:"100%", maxWidth:480, background:"var(--d-bg)", borderTop:"1px solid var(--d-border-mid)", borderRadius:"20px 20px 0 0", padding:"22px 20px 60px" }}
            >
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:16 }}>
                <p className="slam-text" style={{ fontSize:"1.3rem", textTransform:"capitalize" }}>{selectedItem.type}</p>
                <button onClick={() => setSelected(null)} style={{ background:"none", border:"none", cursor:"pointer" }}><X size={15} color="var(--d-ink-3)" /></button>
              </div>
              {selectedItem.image_url && (
                <img src={selectedItem.image_url} alt={selectedItem.type} style={{ width:"100%", height:220, objectFit:"cover", borderRadius:14, marginBottom:14, border:"1px solid var(--d-border)", display:"block" }} />
              )}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:18 }}>
                {[["Color",selectedItem.color],["Fit",selectedItem.fit],["Style",selectedItem.style],["Category",selectedItem.category]].map(([label, val]) => (
                  <div key={label} style={{ padding:"11px 14px", borderRadius:12, background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)" }}>
                    <p className="text-label" style={{ fontSize:"0.45rem", marginBottom:4 }}>{label}</p>
                    <p style={{ fontSize:"0.8rem", color:"var(--d-ink-2)", textTransform:"capitalize" }}>{val}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={() => deleteItem(selectedItem.id)}
                style={{ width:"100%", height:44, borderRadius:12, background:"rgba(192,57,43,0.05)", border:"1px solid rgba(192,57,43,0.18)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}
              >
                <Trash2 size={13} color="var(--d-red)" />
                <span className="text-label" style={{ color:"var(--d-red)" }}>REMOVE ITEM</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid */}
      <div style={{ padding:"0 16px 120px" }}>
        {loading ? (
          <div style={{ display:"flex", justifyContent:"center", padding:"60px 0" }}>
            <Loader2 size={22} color="var(--d-gold)" style={{ animation:"spin-slow 0.9s linear infinite" }} />
          </div>
        ) : !analyzing && filtered.length === 0 ? (
          <motion.div
            initial={{ opacity:0, y:16 }}
            animate={{ opacity:1, y:0 }}
            style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"60px 0", gap:14, textAlign:"center" }}
          >
            <div style={{ width:56, height:56, borderRadius:"50%", border:"1px solid var(--d-border-mid)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Shirt size={22} color="var(--d-ink-4)" />
            </div>
            <p className="slam-text" style={{ fontSize:"1.3rem", color:"var(--d-ink-3)" }}>
              {activeCategory === "all" ? "WARDROBE EMPTY" : `NO ${activeCategory.toUpperCase()} YET`}
            </p>
            <p style={{ fontSize:"0.8rem", color:"var(--d-ink-4)" }}>Tap + to add your first piece</p>
          </motion.div>
        ) : (
          <motion.div layout style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:7 }}>
            <AnimatePresence>
              {filtered.map((item, idx) => (
                <motion.div
                  key={item.id}
                  variants={cardV}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  layout
                  transition={{ delay:idx * 0.03 }}
                  onClick={() => setSelected(item.id)}
                  className="wardrobe-item"
                  style={{ borderRadius:14, overflow:"hidden", cursor:"pointer", background:"rgba(255,255,255,0.5)", border:"1px solid var(--d-border)", aspectRatio:"2/3", position:"relative" }}
                >
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.type} style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} loading="lazy" />
                  ) : (
                    <div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <Shirt size={18} color="var(--d-ink-4)" />
                    </div>
                  )}
                  <div style={{ position:"absolute", bottom:0, left:0, right:0, padding:"16px 8px 8px", background:"linear-gradient(to top, rgba(28,25,18,0.7) 0%, transparent 100%)" }}>
                    <p style={{ fontFamily:"'Bebas Neue'", fontSize:"0.65rem", letterSpacing:"0.06em", color:"white", textTransform:"capitalize" }}>{item.type}</p>
                    <p style={{ fontSize:"0.5rem", color:"rgba(255,255,255,0.5)", fontFamily:"Space Mono", textTransform:"capitalize", letterSpacing:"0.06em" }}>{item.color}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleFileChange} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" style={{ display:"none" }} onChange={handleFileChange} />
    </div>
  );
};

export default Wardrobe;
