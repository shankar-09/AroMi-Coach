import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { usePaywall } from "@/hooks/use-paywall";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Heart, Loader2, AlertCircle, CheckCircle2, TrendingUp, Activity } from "lucide-react";
import { motion } from "framer-motion";

interface Reading {
  label: string;
  hint: string;
  unit: string;
  val: string;
  set: (v: string) => void;
  placeholder: string;
  min: number;
  max: number;
  color: string;
}

export function BloodPressure() {
  const [systolic, setSystolic] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { triggerPaywall } = usePaywall();

  const readings: Reading[] = [
    { label: "Systolic", hint: "The top / higher number", unit: "mmHg", val: systolic, set: setSystolic, placeholder: "120", min: 60, max: 250, color: "text-blue-600 dark:text-blue-400" },
    { label: "Diastolic", hint: "The bottom / lower number", unit: "mmHg", val: diastolic, set: setDiastolic, placeholder: "80", min: 40, max: 160, color: "text-red-600 dark:text-red-400" },
    { label: "Heart Rate", hint: "Beats per minute", unit: "bpm", val: heartRate, set: setHeartRate, placeholder: "72", min: 30, max: 250, color: "text-purple-600 dark:text-purple-400" },
  ];

  const handleAnalyze = async () => {
    if (!systolic || !diastolic || !heartRate) {
      toast({ title: "Missing readings", description: "Please fill in all three fields before analyzing.", variant: "destructive" });
      return;
    }
    const s = parseInt(systolic), d = parseInt(diastolic), h = parseInt(heartRate);
    if (isNaN(s) || isNaN(d) || isNaN(h)) {
      toast({ title: "Invalid values", description: "Please enter numbers only.", variant: "destructive" });
      return;
    }
    try {
      setIsLoading(true);
      setAnalysis(null);
      const res = await fetch("/api/blood-pressure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systolic: s, diastolic: d, heartRate: h }),
        credentials: "include",
      });
      if (res.status === 402) {
        const d2 = await res.json();
        triggerPaywall(d2.feature, d2.used, handleAnalyze);
        return;
      }
      if (!res.ok) throw new Error("Failed to analyze blood pressure");
      setAnalysis(await res.json());
    } catch {
      toast({ title: "Error", description: "Could not analyze blood pressure. Please try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusStyle = (status: string) => {
    if (!status) return { card: "border-border", badge: "bg-muted text-foreground", icon: <Activity className="w-6 h-6" /> };
    const s = status.toLowerCase();
    if (s.includes("normal")) return { card: "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-950/40", badge: "bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200", icon: <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" /> };
    if (s.includes("elevated")) return { card: "border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-950/40", badge: "bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200", icon: <AlertCircle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" /> };
    if (s.includes("high") || s.includes("hypertension")) return { card: "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/40", badge: "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200", icon: <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" /> };
    return { card: "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40", badge: "bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200", icon: <Activity className="w-6 h-6 text-blue-600 dark:text-blue-400" /> };
  };

  const style = analysis ? getStatusStyle(analysis.status) : null;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-red-50/60 dark:from-red-950/20 to-white dark:to-transparent">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12 pt-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center">
              <Heart className="w-6 h-6" />
            </div>
            <h1 className="text-4xl font-display font-bold text-foreground">BP Checker</h1>
          </div>
          <p className="text-muted-foreground text-lg">Enter your readings to get an AI-powered health assessment</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

          {/* ── Input card ── */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Card className="p-6 bg-white dark:bg-slate-900 border border-border shadow-sm">
              <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" /> Enter Your Readings
              </h3>

              <div className="space-y-5 mb-6">
                {readings.map(({ label, hint, unit, val, set, placeholder, color }) => (
                  <div key={label}>
                    <label className="block text-sm font-semibold text-foreground mb-1.5">
                      {label} <span className="font-normal text-muted-foreground">({unit})</span>
                    </label>
                    <div className="relative">
                      <input
                        data-testid={`input-bp-${label.toLowerCase().replace(" ", "-")}`}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder={placeholder}
                        value={val}
                        onChange={e => {
                          const v = e.target.value.replace(/[^0-9]/g, "");
                          set(v);
                        }}
                        className={`
                          w-full px-4 py-3 pr-16 rounded-lg border-2 text-lg font-medium
                          bg-white dark:bg-slate-800
                          border-slate-300 dark:border-slate-600
                          text-foreground placeholder:text-muted-foreground/50
                          focus:outline-none focus:border-primary dark:focus:border-primary
                          focus:ring-2 focus:ring-primary/20
                          transition-colors duration-150
                        `}
                      />
                      <span className={`absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold ${color} pointer-events-none`}>
                        {unit}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{hint}</p>
                  </div>
                ))}
              </div>

              <Button
                onClick={handleAnalyze}
                disabled={isLoading}
                data-testid="button-analyze-bp"
                className="w-full h-12 text-base font-semibold bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white shadow-lg shadow-red-500/20"
              >
                {isLoading
                  ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing...</>
                  : <><Heart className="w-4 h-4 mr-2" />Analyze Reading</>}
              </Button>

              <div className="mt-5 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/40 rounded-lg">
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  <strong>Note:</strong> This tool is for informational purposes only. Always consult a qualified healthcare provider for medical advice.
                </p>
              </div>
            </Card>
          </motion.div>

          {/* ── Results card ── */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            {isLoading && (
              <Card className="p-8 bg-white dark:bg-slate-900 border border-border flex items-center justify-center min-h-80">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
                    <Loader2 className="w-8 h-8 animate-spin text-red-500" />
                  </div>
                  <p className="text-muted-foreground font-medium">Analyzing your readings...</p>
                  <p className="text-xs text-muted-foreground mt-1">AI is assessing your blood pressure</p>
                </div>
              </Card>
            )}

            {analysis && !isLoading && style && (
              <div className="space-y-4">
                {/* Status */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className={`p-6 border-2 ${style.card}`}>
                    <div className="flex items-start gap-3">
                      {style.icon}
                      <div>
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold mb-2 ${style.badge}`}>{analysis.status}</span>
                        <p className="text-sm text-foreground/80 leading-relaxed">{analysis.statusDescription}</p>
                      </div>
                    </div>
                  </Card>
                </motion.div>

                {/* Readings summary */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                  <Card className="p-5 bg-white dark:bg-slate-900 border border-border">
                    <h4 className="font-semibold mb-4 text-sm text-muted-foreground uppercase tracking-wide">Your Readings</h4>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: "Systolic", val: systolic, unit: "mmHg", bg: "bg-blue-50 dark:bg-blue-950/40", color: "text-blue-600 dark:text-blue-400" },
                        { label: "Diastolic", val: diastolic, unit: "mmHg", bg: "bg-red-50 dark:bg-red-950/40", color: "text-red-600 dark:text-red-400" },
                        { label: "Heart Rate", val: heartRate, unit: "bpm", bg: "bg-purple-50 dark:bg-purple-950/40", color: "text-purple-600 dark:text-purple-400" },
                      ].map(({ label, val, unit, bg, color }) => (
                        <div key={label} className={`text-center p-3 ${bg} rounded-xl`}>
                          <p className="text-xs text-muted-foreground mb-1">{label}</p>
                          <p className={`text-2xl font-bold ${color}`}>{val}</p>
                          <p className="text-[10px] text-muted-foreground">{unit}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                </motion.div>

                {/* Suggestions */}
                {analysis.suggestions?.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <Card className="p-5 bg-white dark:bg-slate-900 border border-border">
                      <h4 className="font-semibold mb-4">Personalized Suggestions</h4>
                      <ul className="space-y-3">
                        {analysis.suggestions.map((s: string, i: number) => (
                          <li key={i} className="flex gap-3 text-sm">
                            <span className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">{i + 1}</span>
                            <span className="text-muted-foreground leading-relaxed">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </motion.div>
                )}

                {/* Risk factors */}
                {analysis.riskFactors?.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                    <Card className="p-5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50">
                      <h4 className="font-semibold mb-3 text-amber-800 dark:text-amber-300">⚠ Things to Watch</h4>
                      <ul className="space-y-2">
                        {analysis.riskFactors.map((f: string, i: number) => (
                          <li key={i} className="text-sm text-amber-700 dark:text-amber-400 leading-relaxed">• {f}</li>
                        ))}
                      </ul>
                    </Card>
                  </motion.div>
                )}
              </div>
            )}

            {!analysis && !isLoading && (
              <Card className="p-8 bg-white dark:bg-slate-900 border border-border text-center min-h-80 flex items-center justify-center">
                <div className="text-muted-foreground">
                  <div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-5">
                    <Heart className="w-10 h-10 text-red-300 dark:text-red-700" />
                  </div>
                  <p className="font-medium text-foreground mb-1">Ready to analyze</p>
                  <p className="text-sm">Fill in your readings on the left and tap <strong>Analyze</strong></p>
                </div>
              </Card>
            )}
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
