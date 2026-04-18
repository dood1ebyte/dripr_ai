import { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SwitchCamera, Upload, Zap } from "lucide-react";

interface CameraViewProps {
  onCapture: (imageData: string) => void;
  onUpload: (imageData: string) => void;
}

const MOTION_THRESHOLD = 18;    // pixel diff per channel to count as motion
const STABLE_DURATION  = 1600;  // ms stable before auto-capture
const SCAN_FPS         = 8;     // how often we sample frames

type ScanPhase = "scanning" | "detecting" | "hold" | "capturing";

const getTips = () => [
  "UPPER BODY OR FULL BODY WORKS",
  "FACE THE LIGHT SOURCE",
  "STAND NATURALLY",
  "STEP BACK SLIGHTLY",
];

const CameraView = ({ onCapture, onUpload }: CameraViewProps) => {
  const videoRef    = useRef<HTMLVideoElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement>(null); // tiny frame buffer

  const [stream, setStream]         = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user"|"environment">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flashing, setFlashing]     = useState(false);
  const [capturing, setCapturing]   = useState(false);
  const [tipIdx, setTipIdx]         = useState(0);
  const [cornersIn, setCornersIn]   = useState(false);

  // Auto-scan state
  const [scanPhase, setScanPhase]       = useState<ScanPhase>("scanning");
  const [stability, setStability]       = useState(0);      // 0–1
  const [presenceConf, setPresenceConf] = useState(0);      // 0–1
  const [holdProgress, setHoldProgress] = useState(0);      // 0–1 for the ring
  const [autoEnabled, setAutoEnabled]   = useState(true);

  const stableStartRef   = useRef<number | null>(null);
  const prevFrameRef     = useRef<Uint8ClampedArray | null>(null);
  const scanLoopRef      = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStartRef     = useRef<number | null>(null);
  const capturedRef      = useRef(false);

  // ── Camera bootstrap ──────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      if (stream) stream.getTracks().forEach(t => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width:{ ideal:720 }, height:{ ideal:1280 } },
      });
      if (videoRef.current) videoRef.current.srcObject = s;
      setStream(s);
      setCameraError(null);
      setTimeout(() => setCornersIn(true), 500);
      capturedRef.current = false;
    } catch {
      setCameraError("Camera unavailable");
    }
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    return () => { stream?.getTracks().forEach(t => t.stop()); };
  }, [facingMode]);

  // ── Tip rotation ──────────────────────────────────────────────────────────
  const TIPS = getTips();
  useEffect(() => {
    const iv = setInterval(() => setTipIdx(i => (i + 1) % TIPS.length), 3200);
    return () => clearInterval(iv);
  }, []);

  // ── Frame analysis helpers ─────────────────────────────────────────────────
  const sampleFrame = (): Uint8ClampedArray | null => {
    const video = videoRef.current;
    const sc    = scanCanvasRef.current;
    if (!video || !sc || video.readyState < 2) return null;
    const W = 80, H = 120;
    sc.width = W; sc.height = H;
    const ctx = sc.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, W, H);
    return ctx.getImageData(0, 0, W, H).data;
  };

  const computeMotion = (a: Uint8ClampedArray, b: Uint8ClampedArray): number => {
    let diff = 0;
    for (let i = 0; i < a.length; i += 4) {
      diff += Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2]);
    }
    return diff / (a.length / 4 * 3); // avg per-channel diff
  };

  const computePresence = (data: Uint8ClampedArray): number => {
    // Variance in luminance — blank/uniform scene has low variance
    let sum = 0, sumSq = 0;
    const n = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
      sum += lum; sumSq += lum * lum;
    }
    const mean = sum / n;
    const variance = sumSq / n - mean * mean;
    // Normalize: variance of ~800+ = rich scene; <100 = blank
    return Math.min(Math.sqrt(variance) / 28, 1);
  };

  // ── Auto-scan loop ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (cameraError || !autoEnabled || capturing || capturedRef.current) {
      if (scanLoopRef.current) clearTimeout(scanLoopRef.current);
      return;
    }

    const tick = () => {
      if (capturedRef.current) return;

      const frame = sampleFrame();
      if (!frame) {
        scanLoopRef.current = setTimeout(tick, 1000 / SCAN_FPS);
        return;
      }

      const presence = computePresence(frame);
      setPresenceConf(presence);

      if (presence < 0.35) {
        // No meaningful scene
        prevFrameRef.current = frame;
        stableStartRef.current = null;
        setScanPhase("scanning");
        setStability(0);
        setHoldProgress(0);
        holdStartRef.current = null;
        scanLoopRef.current = setTimeout(tick, 1000 / SCAN_FPS);
        return;
      }

      let motionScore = 0;
      if (prevFrameRef.current) {
        motionScore = computeMotion(prevFrameRef.current, frame);
      }
      prevFrameRef.current = frame;

      const isStable = motionScore < MOTION_THRESHOLD;
      const stabNorm = Math.max(0, 1 - motionScore / (MOTION_THRESHOLD * 2.5));
      setStability(stabNorm);

      if (isStable) {
        if (!stableStartRef.current) stableStartRef.current = Date.now();
        const elapsed = Date.now() - stableStartRef.current;
        const prog = Math.min(elapsed / STABLE_DURATION, 1);
        setHoldProgress(prog);

        if (prog >= 0.1) setScanPhase("hold");

        if (prog >= 1 && !capturedRef.current) {
          capturedRef.current = true;
          setScanPhase("capturing");
          triggerCapture();
          return;
        }
      } else {
        // Motion detected — reset
        if (stableStartRef.current) {
          stableStartRef.current = null;
          setHoldProgress(0);
          setScanPhase(presence > 0.5 ? "detecting" : "scanning");
        }
      }

      if (!capturedRef.current) {
        scanLoopRef.current = setTimeout(tick, 1000 / SCAN_FPS);
      }
    };

    scanLoopRef.current = setTimeout(tick, 800); // short initial delay
    return () => { if (scanLoopRef.current) clearTimeout(scanLoopRef.current); };
  }, [cameraError, autoEnabled, capturing, facingMode]);

  // ── Capture ────────────────────────────────────────────────────────────────
  const triggerCapture = async () => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    setCapturing(true);
    setFlashing(true);
    await new Promise(r => setTimeout(r, 80));
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      if (facingMode === "user") { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
      ctx.drawImage(video, 0, 0);
    }
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    setTimeout(() => {
      setFlashing(false);
      setCapturing(false);
      onCapture(dataUrl);
    }, 300);
  };

  const manualCapture = () => {
    if (capturing || capturedRef.current) return;
    capturedRef.current = true;
    if (scanLoopRef.current) clearTimeout(scanLoopRef.current);
    triggerCapture();
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") onUpload(reader.result); };
    reader.readAsDataURL(file);
  };

  // ── Derived UI ────────────────────────────────────────────────────────────
  const phaseLabel =
    scanPhase === "capturing" ? "CAPTURING" :
    scanPhase === "hold"      ? "HOLD STILL" :
    scanPhase === "detecting" ? "PERSON DETECTED" :
    "SCANNING";

  const phaseColor =
    scanPhase === "capturing" ? "#1C1912" :
    scanPhase === "hold"      ? "#B8975A" :
    scanPhase === "detecting" ? "#7A9E8A" :
    "var(--d-ink-4)";

  const RING_R = 44;
  const RING_C = 314 * RING_R / 100; // circumference for r=44
  const dashOffset = RING_C * (1 - holdProgress);

  return (
    <div style={{ position:"relative", width:"100%", minHeight:"100dvh", background:"var(--d-bg)", display:"flex", flexDirection:"column", overflow:"hidden" }}>

      {/* Subtle top line */}
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"var(--d-border-mid)", zIndex:5 }} />

      {/* Header */}
      <motion.div
        initial={{ opacity:0, y:-16 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.8, ease:[0.16,1,0.3,1] }}
        style={{ position:"relative", zIndex:10, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"44px 24px 16px" }}
      >
        <div>
          <p className="dripr-brand" style={{ fontSize:"1.3rem" }}>DRIPR</p>
          <p className="text-label" style={{ marginTop:3, color:"var(--d-ink-3)" }}>APPEARANCE INTELLIGENCE</p>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <motion.button
            whileTap={{ scale:0.9 }}
            onClick={() => { capturedRef.current = false; setFacingMode(f => f === "user" ? "environment" : "user"); setScanPhase("scanning"); setStability(0); setHoldProgress(0); stableStartRef.current = null; }}
            style={{ width:36, height:36, borderRadius:"50%", background:"rgba(0,0,0,0.05)", border:"1px solid var(--d-border-mid)", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}
          >
            <SwitchCamera size={14} color="var(--d-ink-2)" />
          </motion.button>
        </div>
      </motion.div>

      {/* Camera viewport */}
      <motion.div
        initial={{ opacity:0, scale:0.96 }}
        animate={{ opacity:1, scale:1 }}
        transition={{ duration:1, ease:[0.16,1,0.3,1], delay:0.1 }}
        style={{ position:"relative", flex:1, maxHeight:"60vh", minHeight:"52vw", margin:"0 16px", borderRadius:20, overflow:"hidden", background:"var(--d-surface)", border:"1px solid var(--d-border)" }}
      >
        {cameraError ? (
          <div style={{ width:"100%", height:"100%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:20, minHeight:"52vw" }}>
            <div style={{ width:56, height:56, borderRadius:"50%", border:"1px solid var(--d-border-mid)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Upload size={20} color="var(--d-ink-3)" />
            </div>
            <p className="text-label" style={{ textAlign:"center", padding:"0 32px", lineHeight:1.9 }}>Camera unavailable<br/>Upload a photo instead</p>
            <motion.button
              whileTap={{ scale:0.95 }}
              onClick={() => fileInputRef.current?.click()}
              style={{ padding:"10px 24px", borderRadius:50, background:"var(--d-ink)", color:"var(--d-bg)", fontSize:"0.65rem", fontFamily:"'Bebas Neue'", letterSpacing:"0.15em", border:"none", cursor:"pointer" }}
            >
              UPLOAD PHOTO
            </motion.button>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay playsInline muted
            style={{ width:"100%", height:"100%", objectFit:"cover", display:"block", transform: facingMode === "user" ? "scaleX(-1)" : "none" }}
          />
        )}

        {/* Scanner overlay */}
        {!cameraError && (
          <div style={{ position:"absolute", inset:0, pointerEvents:"none" }}>
            {/* Warm scan beam */}
            <div style={{ position:"absolute", inset:0, overflow:"hidden" }}>
              <div
                className="animate-scan-beam"
                style={{ position:"absolute", left:0, right:0, height:1.5, background:`linear-gradient(90deg, transparent 0%, rgba(184,151,90,0.4) 20%, rgba(184,151,90,0.9) 50%, rgba(184,151,90,0.4) 80%, transparent 100%)`, boxShadow:"0 0 12px rgba(184,151,90,0.4)" }}
              />
            </div>

            {/* Corner brackets */}
            <AnimatePresence>
              {cornersIn && (["tl","tr","bl","br"] as const).map((pos, i) => (
                <motion.div
                  key={pos}
                  className={`scanner-corner ${pos}`}
                  initial={{ opacity:0, scale:0.6 }}
                  animate={{ opacity:1, scale:1 }}
                  transition={{ delay:i * 0.07, duration:0.6, ease:[0.16,1,0.3,1] }}
                  style={{ margin:16, boxShadow:"0 0 8px rgba(184,151,90,0.3)" }}
                />
              ))}
            </AnimatePresence>

            {/* Presence confidence bar (bottom) */}
            <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:"rgba(0,0,0,0.08)" }}>
              <motion.div
                animate={{ width:`${presenceConf * 100}%` }}
                transition={{ duration:0.3 }}
                style={{ height:"100%", background:"var(--d-gold)", transition:"background 0.4s", boxShadow:"0 0 8px rgba(184,151,90,0.5)" }}
              />
            </div>

            {/* Status badge */}
            <AnimatePresence mode="wait">
              <motion.div
                key={phaseLabel}
                initial={{ opacity:0, y:-8 }}
                animate={{ opacity:1, y:0 }}
                exit={{ opacity:0 }}
                transition={{ duration:0.3 }}
                style={{ position:"absolute", top:14, left:"50%", transform:"translateX(-50%)", display:"flex", alignItems:"center", gap:6, padding:"4px 12px", borderRadius:50, background:"rgba(247,244,239,0.85)", backdropFilter:"blur(12px)", border:"1px solid rgba(0,0,0,0.08)" }}
              >
                <motion.div
                  animate={{ opacity:[0.5,1,0.5] }}
                  transition={{ repeat:Infinity, duration:1.5 }}
                  style={{ width:5, height:5, borderRadius:"50%", background:phaseColor }}
                />
                <span className="text-label" style={{ color: phaseColor, fontSize:"0.5rem" }}>{phaseLabel}</span>
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {/* Flash */}
        <AnimatePresence>
          {flashing && (
            <motion.div style={{ position:"absolute", inset:0, background:"white", zIndex:10 }}
              initial={{ opacity:0 }} animate={{ opacity:0.8 }} exit={{ opacity:0 }} transition={{ duration:0.2 }} />
          )}
        </AnimatePresence>
      </motion.div>

      {/* Tip strip */}
      <div style={{ height:36, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", margin:"14px 0 0" }}>
        <AnimatePresence mode="wait">
          <motion.p
            key={tipIdx}
            initial={{ opacity:0, y:10 }}
            animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:-10 }}
            transition={{ duration:0.4 }}
            className="text-label"
            style={{ textAlign:"center" }}
          >
            {TIPS[tipIdx]}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Controls */}
      <motion.div
        initial={{ opacity:0, y:32 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.9, ease:[0.16,1,0.3,1], delay:0.3 }}
        style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:18, padding:"12px 24px 100px" }}
      >
        {/* Capture button with hold-progress ring */}
        <div style={{ position:"relative", display:"flex", alignItems:"center", justifyContent:"center" }}>
          {/* SVG ring */}
          <svg width="100" height="100" viewBox="0 0 100 100" style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%) rotate(-90deg)" }}>
            {/* Track */}
            <circle cx="50" cy="50" r={RING_R} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="2" />
            {/* Progress */}
            <motion.circle
              cx="50" cy="50" r={RING_R}
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ stroke: holdProgress > 0.8 ? "var(--d-ink)" : "var(--d-gold)" }}
              strokeDasharray={RING_C}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration:0.1 }}
            />
          </svg>

          <motion.button
            onClick={manualCapture}
            disabled={capturing}
            className="press-scale"
            whileTap={{ scale:0.92 }}
            style={{ position:"relative", width:72, height:72, borderRadius:"50%", background: scanPhase === "hold" ? "var(--d-ink)" : "var(--d-surface-2)", border:`1px solid ${scanPhase === "hold" ? "var(--d-ink)" : "var(--d-border-strong)"}`, cursor: capturing ? "default" : "pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.3s var(--ease-expo)", zIndex:2 }}
          >
            <AnimatePresence mode="wait">
              {scanPhase === "hold" ? (
                <motion.div key="hold" initial={{ opacity:0, scale:0.7 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}>
                  <Zap size={22} color="var(--d-bg)" fill="var(--d-bg)" />
                </motion.div>
              ) : (
                <motion.div key="idle" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}>
                  <Zap size={20} color="var(--d-ink-2)" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Auto-scan toggle + upload */}
        <div style={{ display:"flex", alignItems:"center", gap:20 }}>
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 18px", borderRadius:50, background:"rgba(0,0,0,0.04)", border:"1px solid var(--d-border-mid)", cursor:"pointer" }}
          >
            <Upload size={12} color="var(--d-ink-3)" />
            <span className="text-label" style={{ color:"var(--d-ink-3)" }}>UPLOAD</span>
          </button>

          <button
            onClick={() => { setAutoEnabled(a => !a); capturedRef.current = false; setScanPhase("scanning"); setHoldProgress(0); stableStartRef.current = null; }}
            style={{ display:"flex", alignItems:"center", gap:7, padding:"8px 14px", borderRadius:50, background: autoEnabled ? "rgba(0,0,0,0.06)" : "rgba(0,0,0,0.03)", border:`1px solid ${autoEnabled ? "var(--d-border-strong)" : "var(--d-border)"}`, cursor:"pointer" }}
          >
            <div style={{ width:7, height:7, borderRadius:"50%", background: autoEnabled ? "var(--d-gold)" : "var(--d-ink-4)", transition:"background 0.3s" }} />
            <span className="text-label" style={{ color: autoEnabled ? "var(--d-ink-2)" : "var(--d-ink-4)" }}>AUTO</span>
          </button>
        </div>
      </motion.div>

      <canvas ref={canvasRef} style={{ display:"none" }} />
      <canvas ref={scanCanvasRef} style={{ display:"none" }} width="80" height="120" />
      <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleUpload} />
    </div>
  );
};

export default CameraView;
