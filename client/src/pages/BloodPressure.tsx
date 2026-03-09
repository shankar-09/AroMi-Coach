import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Heart, Loader2, AlertCircle, CheckCircle2, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export function BloodPressure() {
  const [systolic, setSystolic] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleAnalyze = async () => {
    if (!systolic || !diastolic || !heartRate) {
      toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch("/api/blood-pressure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systolic: parseInt(systolic),
          diastolic: parseInt(diastolic),
          heartRate: parseInt(heartRate),
        }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to analyze blood pressure");
      const data = await res.json();
      setAnalysis(data);
    } catch (err) {
      toast({ title: "Error", description: "Could not analyze blood pressure", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status.includes("Normal")) return "text-green-600 bg-green-50/50 dark:bg-green-950/30";
    if (status.includes("Elevated")) return "text-yellow-600 bg-yellow-50/50 dark:bg-yellow-950/30";
    if (status.includes("High")) return "text-red-600 bg-red-50/50 dark:bg-red-950/30";
    return "text-blue-600 bg-blue-50/50 dark:bg-blue-950/30";
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-red-50/80 to-white dark:from-slate-950 dark:to-slate-900">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">Blood Pressure Checker</h1>
          <p className="text-muted-foreground text-lg">Monitor your blood pressure and get personalized health insights</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Card className="p-8 bg-white/50 backdrop-blur-sm border border-white/20 hover-elevate">
              <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                <Heart className="w-6 h-6 text-red-500" />
                Enter Your Readings
              </h3>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Systolic (mmHg)</label>
                  <Input
                    type="number"
                    placeholder="e.g., 120"
                    value={systolic}
                    onChange={(e) => setSystolic(e.target.value)}
                    className="bg-white/70 border-white/30 focus:border-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">The top number</p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Diastolic (mmHg)</label>
                  <Input
                    type="number"
                    placeholder="e.g., 80"
                    value={diastolic}
                    onChange={(e) => setDiastolic(e.target.value)}
                    className="bg-white/70 border-white/30 focus:border-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">The bottom number</p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Heart Rate (bpm)</label>
                  <Input
                    type="number"
                    placeholder="e.g., 72"
                    value={heartRate}
                    onChange={(e) => setHeartRate(e.target.value)}
                    className="bg-white/70 border-white/30 focus:border-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Beats per minute</p>
                </div>
              </div>

              <Button
                onClick={handleAnalyze}
                disabled={isLoading}
                className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-6"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Analyze Reading
                  </>
                )}
              </Button>

              <div className="mt-6 p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> These readings are for informational purposes only. Always consult with a healthcare provider for medical advice.
                </p>
              </div>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            {isLoading && (
              <Card className="p-8 bg-white/50 backdrop-blur-sm border border-white/20 flex items-center justify-center min-h-96">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
                  <p className="text-muted-foreground">Analyzing your blood pressure...</p>
                </div>
              </Card>
            )}

            {analysis && !isLoading && (
              <div className="space-y-4">
                <Card className={`p-6 backdrop-blur-sm border border-white/20 hover-elevate ${getStatusColor(analysis.status)}`}>
                  <div className="flex items-start gap-3 mb-4">
                    {analysis.status.includes("Normal") ? (
                      <CheckCircle2 className="w-6 h-6 mt-1" />
                    ) : (
                      <AlertCircle className="w-6 h-6 mt-1" />
                    )}
                    <div>
                      <h3 className="text-xl font-semibold">{analysis.status}</h3>
                      <p className="text-sm opacity-90">{analysis.statusDescription}</p>
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-white/50 backdrop-blur-sm border border-white/20 hover-elevate">
                  <h4 className="font-semibold mb-4">Your Readings Summary</h4>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="text-center p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-lg">
                      <p className="text-xs text-muted-foreground">Systolic</p>
                      <p className="text-2xl font-bold text-blue-600">{systolic}</p>
                    </div>
                    <div className="text-center p-3 bg-red-50/50 dark:bg-red-950/30 rounded-lg">
                      <p className="text-xs text-muted-foreground">Diastolic</p>
                      <p className="text-2xl font-bold text-red-600">{diastolic}</p>
                    </div>
                    <div className="text-center p-3 bg-purple-50/50 dark:bg-purple-950/30 rounded-lg">
                      <p className="text-xs text-muted-foreground">Heart Rate</p>
                      <p className="text-2xl font-bold text-purple-600">{heartRate}</p>
                    </div>
                  </div>
                </Card>

                {analysis.suggestions && analysis.suggestions.length > 0 && (
                  <Card className="p-6 bg-white/50 backdrop-blur-sm border border-white/20 hover-elevate">
                    <h4 className="font-semibold mb-4">Personalized Suggestions</h4>
                    <ul className="space-y-3">
                      {analysis.suggestions.map((suggestion: string, idx: number) => (
                        <li key={idx} className="flex gap-3 text-sm">
                          <span className="text-green-500 shrink-0">✓</span>
                          <span className="text-muted-foreground">{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                {analysis.riskFactors && analysis.riskFactors.length > 0 && (
                  <Card className="p-6 bg-yellow-50/50 dark:bg-yellow-950/30 border border-yellow-200/50 hover-elevate">
                    <h4 className="font-semibold mb-3 text-yellow-800 dark:text-yellow-300">Things to Watch</h4>
                    <ul className="space-y-2">
                      {analysis.riskFactors.map((factor: string, idx: number) => (
                        <li key={idx} className="text-sm text-yellow-700 dark:text-yellow-200 flex gap-2">
                          <span>⚠</span> {factor}
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </div>
            )}

            {!analysis && !isLoading && (
              <Card className="p-8 bg-white/50 backdrop-blur-sm border border-white/20 text-center min-h-96 flex items-center justify-center">
                <div className="text-muted-foreground">
                  <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Enter your readings to get personalized health insights</p>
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
