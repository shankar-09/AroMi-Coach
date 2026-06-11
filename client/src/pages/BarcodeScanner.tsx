import { useState, useEffect, useRef, useCallback } from "react";
import { usePaywall } from "@/hooks/use-paywall";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import {
  ScanBarcode, Loader2, RotateCcw, ShieldCheck, ShieldAlert,
  Flame, Beef, Wheat, Droplet,
} from "lucide-react";

export function BarcodeScanner() {
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { triggerPaywall } = usePaywall();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readerRef = useRef<any>(null);
  // Guard flag — prevents multiple lookups when barcode fires on multiple frames
  const hasScannedRef = useRef(false);

  useEffect(() => {
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  const lookupBarcode = useCallback(async (barcode: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/barcode/lookup/${encodeURIComponent(barcode)}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (res.status === 402) {
        triggerPaywall(data.feature ?? "barcode", data.used ?? 5, () => lookupBarcode(barcode));
        return;
      }
      if (!res.ok) throw new Error(data.message || "Product not found");
      setResult(data);
    } catch (err: any) {
      if (err?.message !== "Usage limit reached") {
        setError(err.message || "Product not found. Try scanning again.");
      }
    } finally {
      setLoading(false);
    }
  }, [triggerPaywall]);

  const startScanner = async () => {
    setError(null);
    setResult(null);
    hasScannedRef.current = false;

    try {
      // 1. Open camera with rear-facing preference
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        await videoRef.current.play();
      }
      setScanning(true);

      // 2. Lazy-load ZXing (only loads once, cached by Vite)
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      readerRef.current = new BrowserMultiFormatReader();

      // 3. Poll canvas frames — avoids the ZXing decodeFromVideoDevice race condition
      //    where controlsRef isn't assigned yet when the first decode fires.
      intervalRef.current = setInterval(async () => {
        if (hasScannedRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;

        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        try {
          const decoded = await readerRef.current.decodeFromCanvas(canvas);
          if (decoded && !hasScannedRef.current) {
            hasScannedRef.current = true; // lock immediately to prevent re-entry
            const barcode = decoded.getText();
            stopCamera();
            lookupBarcode(barcode);
          }
        } catch {
          // ZXing throws NotFoundException on every frame with no barcode — that's expected
        }
      }, 400);
    } catch {
      setError("Camera access denied. Please allow camera permissions and try again.");
      stopCamera();
    }
  };

  const reset = () => {
    stopCamera();
    setResult(null);
    setError(null);
    hasScannedRef.current = false;
  };

  const verdict = result?.recommendation?.verdict;
  const isHealthy = verdict === "yes";
  const isModerate = verdict === "moderate";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-amber-50/80 to-white">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12 pt-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="text-4xl font-display font-bold text-foreground mb-2 flex items-center gap-3">
            <ScanBarcode className="w-9 h-9 text-amber-500" />
            Barcode Scanner
          </h1>
          <p className="text-muted-foreground text-lg">
            Scan any food product barcode to get full nutrition details and an AI health verdict.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* ── Camera panel ── */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Card className="p-6 bg-white/60 backdrop-blur-sm border border-white/30 shadow-md">
              <h3 className="font-semibold text-lg mb-4">Camera Scanner</h3>

              {/* Video viewport */}
              <div className="relative w-full aspect-video bg-gray-900 rounded-xl overflow-hidden mb-4">
                <video
                  ref={videoRef}
                  className={`w-full h-full object-cover ${scanning ? "block" : "hidden"}`}
                  muted
                  playsInline
                />
                {/* Hidden canvas used only for ZXing frame grabs */}
                <canvas ref={canvasRef} className="hidden" />

                {!scanning && !loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white/50 gap-3">
                    <ScanBarcode className="w-16 h-16 opacity-40" />
                    <p className="text-sm">Camera inactive</p>
                  </div>
                )}

                {scanning && (
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Aim box */}
                    <div className="absolute inset-8 border-2 border-amber-400 rounded-lg opacity-80" />
                    {/* Corner accents */}
                    <div className="absolute top-8 left-8 w-6 h-6 border-t-4 border-l-4 border-amber-400 rounded-tl" />
                    <div className="absolute top-8 right-8 w-6 h-6 border-t-4 border-r-4 border-amber-400 rounded-tr" />
                    <div className="absolute bottom-8 left-8 w-6 h-6 border-b-4 border-l-4 border-amber-400 rounded-bl" />
                    <div className="absolute bottom-8 right-8 w-6 h-6 border-b-4 border-r-4 border-amber-400 rounded-br" />
                    {/* Scan line */}
                    <motion.div
                      animate={{ top: ["30%", "70%", "30%"] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute left-8 right-8 h-0.5 bg-amber-400 opacity-90"
                      style={{ position: "absolute" }}
                    />
                    <p className="absolute bottom-2 left-0 right-0 text-center text-xs text-white bg-black/50 py-1">
                      Scanning… align barcode within the box
                    </p>
                  </div>
                )}

                {loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-white gap-3">
                    <Loader2 className="w-10 h-10 animate-spin text-amber-400" />
                    <p className="text-sm font-medium">Looking up product…</p>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex gap-3">
                {!scanning && !loading && !result && (
                  <Button
                    onClick={startScanner}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-semibold"
                    data-testid="button-start-scanning"
                  >
                    <ScanBarcode className="w-4 h-4 mr-2" />
                    Start Scanning
                  </Button>
                )}
                {scanning && (
                  <Button variant="destructive" onClick={stopCamera} className="flex-1" data-testid="button-stop-camera">
                    Stop Camera
                  </Button>
                )}
                {(result || error) && (
                  <Button variant="outline" onClick={reset} className="flex-1" data-testid="button-scan-again">
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Scan Again
                  </Button>
                )}
              </div>

              {error && (
                <p className="mt-3 text-sm text-red-500 bg-red-50 rounded-lg p-3" data-testid="text-error">
                  {error}
                </p>
              )}

              <div className="mt-4 p-3 bg-amber-50 rounded-lg text-xs text-muted-foreground space-y-1">
                <p>✅ Works with biscuits, chips, drinks, protein powders, cereals & more</p>
                <p>📦 Point camera at the barcode on the back/side of the package</p>
                <p>💡 Ensure good lighting and hold steady for faster scanning</p>
              </div>
            </Card>
          </motion.div>

          {/* ── Results panel ── */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                  data-testid="section-result"
                >
                  {/* Product name */}
                  <Card className="p-5 bg-white/70 border border-white/40 shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">Product</p>
                    <h2 className="text-xl font-bold text-foreground">{result.productName}</h2>
                    {result.brand && <p className="text-sm text-muted-foreground mt-0.5">{result.brand}</p>}
                    {result.servingSize && (
                      <p className="text-xs text-muted-foreground mt-1">Serving size: {result.servingSize}</p>
                    )}
                  </Card>

                  {/* AI Verdict */}
                  {result.recommendation && (
                    <Card
                      className={`p-5 border shadow-sm ${
                        isHealthy
                          ? "bg-green-50 border-green-200"
                          : isModerate
                          ? "bg-yellow-50 border-yellow-200"
                          : "bg-red-50 border-red-200"
                      }`}
                      data-testid="card-verdict"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {isHealthy ? (
                          <ShieldCheck className="w-5 h-5 text-green-600 shrink-0" />
                        ) : (
                          <ShieldAlert className={`w-5 h-5 shrink-0 ${isModerate ? "text-yellow-600" : "text-red-500"}`} />
                        )}
                        <span
                          className={`font-bold text-base ${
                            isHealthy ? "text-green-700" : isModerate ? "text-yellow-700" : "text-red-600"
                          }`}
                        >
                          {isHealthy
                            ? "✅ Good to Eat"
                            : isModerate
                            ? "⚠️ Eat in Moderation"
                            : "❌ Avoid or Limit"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {result.recommendation.reason}
                      </p>
                    </Card>
                  )}

                  {/* Nutrition grid — uses STATIC class names so Tailwind doesn't purge them */}
                  {result.nutrition && (
                    <Card className="p-5 bg-white/70 border border-white/40 shadow-sm">
                      <h4 className="font-semibold mb-3 text-sm text-foreground">Nutrition per 100g</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {result.nutrition.calories != null && (
                          <div className="flex items-center gap-2 bg-orange-50 rounded-lg p-2 border border-orange-100">
                            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Calories</p>
                              <p className="text-sm font-bold text-orange-600">{result.nutrition.calories} kcal</p>
                            </div>
                          </div>
                        )}
                        {result.nutrition.protein != null && (
                          <div className="flex items-center gap-2 bg-red-50 rounded-lg p-2 border border-red-100">
                            <Beef className="w-4 h-4 text-red-500 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Protein</p>
                              <p className="text-sm font-bold text-red-600">{result.nutrition.protein}g</p>
                            </div>
                          </div>
                        )}
                        {result.nutrition.carbs != null && (
                          <div className="flex items-center gap-2 bg-yellow-50 rounded-lg p-2 border border-yellow-100">
                            <Wheat className="w-4 h-4 text-yellow-600 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Carbs</p>
                              <p className="text-sm font-bold text-yellow-700">{result.nutrition.carbs}g</p>
                            </div>
                          </div>
                        )}
                        {result.nutrition.sugar != null && (
                          <div className="flex items-center gap-2 bg-pink-50 rounded-lg p-2 border border-pink-100">
                            <Droplet className="w-4 h-4 text-pink-500 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Sugar</p>
                              <p className="text-sm font-bold text-pink-600">{result.nutrition.sugar}g</p>
                            </div>
                          </div>
                        )}
                        {result.nutrition.fat != null && (
                          <div className="flex items-center gap-2 bg-blue-50 rounded-lg p-2 border border-blue-100">
                            <Droplet className="w-4 h-4 text-blue-400 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Fat</p>
                              <p className="text-sm font-bold text-blue-600">{result.nutrition.fat}g</p>
                            </div>
                          </div>
                        )}
                        {result.nutrition.fiber != null && (
                          <div className="flex items-center gap-2 bg-green-50 rounded-lg p-2 border border-green-100">
                            <Wheat className="w-4 h-4 text-green-600 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Fiber</p>
                              <p className="text-sm font-bold text-green-600">{result.nutrition.fiber}g</p>
                            </div>
                          </div>
                        )}
                        {result.nutrition.sodium != null && (
                          <div className="flex items-center gap-2 bg-purple-50 rounded-lg p-2 border border-purple-100">
                            <Droplet className="w-4 h-4 text-purple-400 shrink-0" />
                            <div>
                              <p className="text-[10px] text-muted-foreground">Sodium</p>
                              <p className="text-sm font-bold text-purple-600">{result.nutrition.sodium}mg</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}

                  {/* Vitamins */}
                  {result.vitamins && result.vitamins.length > 0 && (
                    <Card className="p-4 bg-white/70 border border-white/40 shadow-sm">
                      <h4 className="font-semibold text-sm mb-2 text-foreground">Vitamins & Minerals</h4>
                      <div className="flex flex-wrap gap-2">
                        {result.vitamins.map((v: string, i: number) => (
                          <span
                            key={i}
                            className="text-xs px-2.5 py-1 bg-purple-100 text-purple-700 rounded-full font-medium"
                          >
                            {v}
                          </span>
                        ))}
                      </div>
                    </Card>
                  )}
                </motion.div>
              ) : !loading ? (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Card className="p-8 bg-white/50 border border-white/20 flex flex-col items-center justify-center min-h-[420px] text-center text-muted-foreground">
                    <ScanBarcode className="w-14 h-14 mb-4 opacity-25" />
                    <p className="font-semibold mb-1">No product scanned yet</p>
                    <p className="text-sm">Click "Start Scanning" and point the camera at any food product's barcode</p>
                  </Card>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
