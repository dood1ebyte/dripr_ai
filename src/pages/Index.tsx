import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatePresence, motion } from "framer-motion";
import CameraView from "@/components/CameraView";
import AnalyzingScreen from "@/components/AnalyzingScreen";
import ResultsScreen from "@/components/ResultsScreen";
import OccasionSelect from "@/components/OccasionSelect";
import OutfitLoading from "@/components/OutfitLoading";
import OutfitResults from "@/components/OutfitResults";
import ScanFailed from "@/components/ScanFailed";
import WardrobePrompt from "@/components/WardrobePrompt";

type AppState =
  | "camera" | "analyzing" | "scan-failed"
  | "results" | "occasion" | "wardrobe-prompt"
  | "outfit-loading" | "outfit-results";

const pv = {
  initial: { opacity:0 },
  animate: { opacity:1, transition:{ duration:0.35, ease:[0.16,1,0.3,1] as const } },
  exit:    { opacity:0, transition:{ duration:0.2 } },
};

const Index = () => {
  const { user } = useAuth();
  const [state, setState]           = useState<AppState>("camera");
  const [result, setResult]         = useState<any>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [occasion, setOccasion]     = useState<string>("");
  const [outfitData, setOutfitData] = useState<any>(null);
  const [scanError, setScanError]   = useState({ message:"", guidance:"" });
  const [wardrobeItems, setWardrobeItems] = useState<any[]>([]);

  useEffect(() => { if (user) fetchWardrobe(); }, [user]);

  const fetchWardrobe = async () => {
    if (!user) return;
    const { data } = await supabase.from("wardrobe_items").select("*").eq("user_id", user.id);
    setWardrobeItems(data || []);
  };

  const analyzeImage = async (imageData: string) => {
    setCapturedImage(imageData);
    setState("analyzing");
    try {
      const { data, error } = await supabase.functions.invoke("analyze-body", { body:{ image:imageData } });
      if (error) {
        if (error.message?.includes("422") || error.message?.includes("scan_failed")) {
          throw { scan_failed:true, message:"Scan failed", guidance:"Try stepping back for a clearer view." };
        }
        throw error;
      }
      if (data?.error === "scan_failed") {
        setScanError({ message:data.message || "Scan failed.", guidance:data.guidance || "Ensure your body is visible." });
        setState("scan-failed");
        return;
      }
      if (data?.error) throw new Error(data.error);
      setResult(data);
      setState("results");
    } catch (err: any) {
      if (err.scan_failed) {
        setScanError({ message:err.message, guidance:err.guidance });
        setState("scan-failed");
        return;
      }
      toast.error(err.message || "Something went wrong. Please try again.");
      setState("camera");
    }
  };

  const generateOutfit = async (withWardrobe: boolean) => {
    setState("outfit-loading");
    try {
      const body: any = { body_analysis:result, occasion };
      if (withWardrobe && wardrobeItems.length > 0) {
        body.wardrobe_items = wardrobeItems.map(item => ({
          id:item.id, type:item.type, color:item.color,
          fit:item.fit, style:item.style, category:item.category,
        }));
      }
      const { data, error } = await supabase.functions.invoke("generate-outfit", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setOutfitData(data);
      setState("outfit-results");
    } catch (err: any) {
      toast.error(err.message || "Couldn't generate your outfit.");
      setState("occasion");
    }
  };

  const handleReset = () => {
    setState("camera");
    setResult(null);
    setCapturedImage(null);
    setOccasion("");
    setOutfitData(null);
  };

  return (
    <div style={{ minHeight:"100dvh", background:"var(--d-bg)" }}>
      <AnimatePresence mode="wait">
        <motion.div key={state} variants={pv} initial="initial" animate="animate" exit="exit" style={{ minHeight:"100dvh" }}>
          {state === "camera"          && <CameraView onCapture={analyzeImage} onUpload={analyzeImage} />}
          {state === "analyzing"       && <AnalyzingScreen />}
          {state === "scan-failed"     && <ScanFailed message={scanError.message} guidance={scanError.guidance} onRetry={() => setState("camera")} />}
          {state === "results"         && result && <ResultsScreen result={result} capturedImage={capturedImage} onReset={() => setState("camera")} onContinue={() => setState("occasion")} />}
          {state === "occasion"        && <OccasionSelect onSelect={occ => { setOccasion(occ); setState("wardrobe-prompt"); }} />}
          {state === "wardrobe-prompt" && <WardrobePrompt hasWardrobe={wardrobeItems.length > 0} onUseWardrobe={() => generateOutfit(true)} onSkip={() => generateOutfit(false)} />}
          {state === "outfit-loading"  && <OutfitLoading />}
          {state === "outfit-results"  && outfitData && <OutfitResults data={outfitData} occasion={occasion} capturedImage={capturedImage} onReset={handleReset} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default Index;
