import { useState, useEffect, useRef } from "react";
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<any>(null);
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    return () => stopScanner();
  }, []);

  const stopScanner = () => {
    try { controlsRef.current?.stop(); } catch {}
    readerRef.current = null;
    controlsRef.current = null;
    setScanning(false);
  };

  const startScanner = async () => {
    setError(null);
    setResult(null);
    setScanning(true);
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;

      // Get available cameras and prefer rear-facing
      const devices = await BrowserMultiFormatReader.listVideoInputDevices();
      const deviceId = devices.find(d =>
        d.label.toLowerCase().includes("back") ||
        d.label.toLowerCase().includes("rear") ||
        d.label.toLowerCase().includes("environment")
      )?.deviceId ?? devices[0]?.deviceId ?? undefined;

      controlsRef.current = await reader.decodeFromVideoDevice(
        deviceId,
        videoRef.current!,
        (res, err) => {
          if (res) {
            const barcode = res.getText();
            stopScanner();
            lookupBarcode(barcode);
          }
        }
      );
    } catch (err: any) {
      setError("Camera access denied. Please allow camera permissions and try again.");
      setScanning(false);
    }
  };

  const lookupBarcode = async (barcode: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/barcode/lookup/${encodeURIComponent(barcode)}`, {
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Product not found");
      }
      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Product not found in database. Try scanning again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    stopScanner();
    setResult(null);
    setError(null);
  };

  const verdict = result?.recommendation?.verdict;
  const isHealthy = verdict === "yes";
  const isModerate = verdict === "moderate";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-amber-50/80 to-white dark:from-slate-950 dark:to-slate-900">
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
          {/* Camera panel */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Card className="p-6 bg-white/60 backdrop-blur-sm border border-white/30 shadow-md">
              <h3 className="font-semibold text-lg mb-4">Camera Scanner</h3>

              {/* Video viewport */}
              <div className="relative w-full aspect-video bg-black/80 rounded-xl overflow-hidden mb-4">
                <video
                  ref={videoRef}
                  className={`w-full h-full object-cover ${scanning ? "block" : "hidden"}`}
                  muted
                  playsInline
                />

                {!scanning && !loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white/60 gap-3">
                    <ScanBarcode className="w-16 h-16 opacity-40" />
                    <p className="text-sm">Camera inactive</p>
                  </div>
                )}

                {scanning && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-6 border-2 border-amber-400/80 rounded-lg" />
                    <motion.div
                      animate={{ top: ["20%", "80%", "20%"] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute left-6 right-6 h-0.5 bg-amber-400/90"
                      style={{ position: "absolute" }}
                    />
                    <p className="absolute bottom-2 left-0 right-0 text-center text-xs text-white bg-black/50 py-1">
                      Scanning… point at barcode
                    </p>
                  </div>
                )}

                {loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white gap-3">
                    <Loader2 className="w-10 h-10 animate-spin" />
                    <p className="text-sm">Looking up product…</p>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex gap-3">
                {!scanning && !loading && !result && (
                  <Button
                    onClick={startScanner}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-semibold"
                  >
                    <ScanBarcode className="w-4 h-4 mr-2" />
                    Start Scanning
                  </Button>
                )}
                {scanning && (
                  <Button variant="destructive" onClick={stopScanner} className="flex-1">
                    Stop Camera
                  </Button>
                )}
                {(result || error) && (
                  <Button variant="outline" onClick={reset} className="flex-1">
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Scan Again
                  </Button>
                )}
              </div>

              {error && (
                <p className="mt-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/30 rounded-lg p-3">
                  {error}
                </p>
              )}

              <div className="mt-4 p-3 bg-amber-50/70 dark:bg-amber-950/30 rounded-lg text-xs text-muted-foreground space-y-1">
                <p>✅ Works with biscuits, chips, energy drinks, protein powders, cereals & more</p>
                <p>📦 Point camera at the barcode on the back/side of the package</p>
                <p>💡 Ensure good lighting for faster scanning</p>
              </div>
            </Card>
          </motion.div>

          {/* Results panel */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {/* Product name */}
                  <Card className="p-5 bg-white/60 backdrop-blur-sm border border-white/30">
                    <p className="text-xs text-muted-foreground mb-1">Product</p>
                    <h2 className="text-xl font-bold">{result.productName}</h2>
                    {result.brand && <p className="text-sm text-muted-foreground">{result.brand}</p>}
                    {result.servingSize && (
                      <p className="text-xs text-muted-foreground mt-1">Serving: {result.servingSize}</p>
                    )}
                  </Card>

                  {/* AI Verdict */}
                  {result.recommendation && (
                    <Card
                      className={`p-5 border ${
                        isHealthy
                          ? "bg-green-50/60 border-green-200/60"
                          : isModerate
                          ? "bg-yellow-50/60 border-yellow-200/60"
                          : "bg-red-50/60 border-red-200/60"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {isHealthy ? (
                          <ShieldCheck className="w-5 h-5 text-green-600" />
                        ) : (
                          <ShieldAlert className={`w-5 h-5 ${isModerate ? "text-yellow-600" : "text-red-500"}`} />
                        )}
                        <span
                          className={`font-bold text-base ${
                            isHealthy
                              ? "text-green-700"
                              : isModerate
                              ? "text-yellow-700"
                              : "text-red-600"
                          }`}
                        >
                          {isHealthy
                            ? "✅ Good to Eat"
                            : isModerate
                            ? "⚠️ Eat in Moderation"
                            : "❌ Avoid or Limit"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{result.recommendation.reason}</p>
                    </Card>
                  )}

                  {/* Nutrition grid */}
                  {result.nutrition && (
                    <Card className="p-5 bg-white/60 backdrop-blur-sm border border-white/30">
                      <h4 className="font-semibold mb-3 text-sm">Nutrition (per 100g)</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {result.nutrition.calories != null && (
                          <NutrientBox icon={<Flame className="w-4 h-4 text-orange-500" />} label="Calories" value={`${result.nutrition.calories} kcal`} color="orange" />
                        )}
                        {result.nutrition.protein != null && (
                          <NutrientBox icon={<Beef className="w-4 h-4 text-red-500" />} label="Protein" value={`${result.nutrition.protein}g`} color="red" />
                        )}
                        {result.nutrition.carbs != null && (
                          <NutrientBox icon={<Wheat className="w-4 h-4 text-yellow-600" />} label="Carbs" value={`${result.nutrition.carbs}g`} color="yellow" />
                        )}
                        {result.nutrition.sugar != null && (
                          <NutrientBox icon={<Droplet className="w-4 h-4 text-pink-500" />} label="Sugar" value={`${result.nutrition.sugar}g`} color="pink" />
                        )}
                        {result.nutrition.fat != null && (
                          <NutrientBox icon={<Droplet className="w-4 h-4 text-blue-400" />} label="Fat" value={`${result.nutrition.fat}g`} color="blue" />
                        )}
                        {result.nutrition.fiber != null && (
                          <NutrientBox icon={<Wheat className="w-4 h-4 text-green-600" />} label="Fiber" value={`${result.nutrition.fiber}g`} color="green" />
                        )}
                        {result.nutrition.sodium != null && (
                          <NutrientBox icon={<Droplet className="w-4 h-4 text-purple-400" />} label="Sodium" value={`${result.nutrition.sodium}mg`} color="purple" />
                        )}
                      </div>
                    </Card>
                  )}

                  {/* Vitamins */}
                  {result.vitamins && result.vitamins.length > 0 && (
                    <Card className="p-4 bg-white/60 backdrop-blur-sm border border-white/30">
                      <h4 className="font-semibold text-sm mb-2">Vitamins & Minerals</h4>
                      <div className="flex flex-wrap gap-2">
                        {result.vitamins.map((v: string, i: number) => (
                          <span key={i} className="text-xs px-2 py-1 bg-purple-100/70 text-purple-700 rounded-full">
                            {v}
                          </span>
                        ))}
                      </div>
                    </Card>
                  )}
                </motion.div>
              ) : !loading ? (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Card className="p-8 bg-white/50 backdrop-blur-sm border border-white/20 flex flex-col items-center justify-center min-h-[420px] text-center text-muted-foreground">
                    <ScanBarcode className="w-14 h-14 mb-4 opacity-30" />
                    <p className="font-medium mb-1">No product scanned yet</p>
                    <p className="text-sm">Start the camera and point it at a food product's barcode</p>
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

function NutrientBox({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className={`flex items-center gap-2 bg-${color}-50/60 dark:bg-${color}-950/30 rounded-lg p-2`}>
      {icon}
      <div>
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <p className={`text-sm font-bold text-${color}-600`}>{value}</p>
      </div>
    </div>
  );
}
