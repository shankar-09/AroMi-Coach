import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { usePaywall } from "@/hooks/use-paywall";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Camera, Loader2, Apple, ArrowRight, Leaf } from "lucide-react";
import { motion } from "framer-motion";

export function FoodScanner() {
  const [image, setImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { triggerPaywall } = usePaywall();

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      setImage(base64);
      await analyzeFood(base64);
    };
    reader.readAsDataURL(file);
  };

  const analyzeFood = async (base64: string) => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
        credentials: "include",
      });

      if (res.status === 402) {
        const d = await res.json();
        triggerPaywall(d.feature, d.used, () => analyzeFood(base64));
        return;
      }
      if (!res.ok) throw new Error("Failed to analyze food");
      const data = await res.json();
      setAnalysis(data);
      toast({ title: "Food Analyzed", description: "Check the nutrition details below." });
    } catch (err) {
      toast({ title: "Error", description: "Could not analyze the food image", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-green-50/80 dark:from-green-950/20 to-white dark:to-transparent">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-12 pt-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">Food Scanner</h1>
          <p className="text-muted-foreground text-lg">Take a photo of your food and get detailed nutrition information</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <Card className="p-8 border-2 border-dashed border-primary/30 bg-white/50 dark:bg-white/5 backdrop-blur-sm hover-elevate">
              <div className="text-center">
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="food-image" data-testid="input-food-image" />
                <label htmlFor="food-image" className="cursor-pointer">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 mx-auto mb-6 flex items-center justify-center hover:shadow-lg transition-shadow">
                    <Camera className="w-12 h-12 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Upload Food Photo</h3>
                  <p className="text-muted-foreground mb-4">Click to select an image or take a photo</p>
                  <Button className="bg-primary hover:bg-primary/90 text-white">Choose Image</Button>
                </label>
              </div>
              {image && <div className="mt-6"><img src={image} alt="Food" className="w-full rounded-lg max-h-80 object-cover" /></div>}
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            {isLoading && (
              <Card className="p-8 bg-white/50 dark:bg-white/5 backdrop-blur-sm border border-white/20 flex items-center justify-center min-h-96">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
                  <p className="text-muted-foreground">Analyzing your food...</p>
                </div>
              </Card>
            )}

            {analysis && !isLoading && (
              <div className="space-y-4">
                <Card className="p-6 bg-white/50 dark:bg-white/5 backdrop-blur-sm border border-white/20 hover-elevate">
                  <h3 className="text-2xl font-semibold mb-2 flex items-center gap-2">
                    <Apple className="w-6 h-6 text-green-500" /> {analysis.foodName}
                  </h3>
                  <p className="text-muted-foreground mb-4">{analysis.description}</p>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-blue-50 dark:bg-blue-950/40 p-4 rounded-lg">
                      <p className="text-sm text-muted-foreground">Calories</p>
                      <p className="text-2xl font-bold text-blue-600">{analysis.calories} kcal</p>
                    </div>
                    <div className="bg-orange-50 dark:bg-orange-950/40 p-4 rounded-lg">
                      <p className="text-sm text-muted-foreground">Serving Size</p>
                      <p className="text-lg font-semibold text-orange-600">{analysis.servingSize}</p>
                    </div>
                  </div>
                </Card>

                {analysis.macronutrients && (
                  <Card className="p-6 bg-white/50 dark:bg-white/5 backdrop-blur-sm border border-white/20 hover-elevate">
                    <h4 className="font-semibold mb-3">Macronutrients</h4>
                    <div className="space-y-2">
                      {[["Protein", analysis.macronutrients.protein, "text-red-600"], ["Carbs", analysis.macronutrients.carbs, "text-yellow-600"], ["Fat", analysis.macronutrients.fat, "text-yellow-700"], ["Fiber", analysis.macronutrients.fiber, "text-green-600"]].map(([label, val, cls]) => (
                        <div key={label as string} className="flex justify-between items-center">
                          <span className="text-muted-foreground">{label}</span>
                          <span className={`font-semibold ${cls}`}>{val}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {analysis.vitamins?.length > 0 && (
                  <Card className="p-6 bg-white/50 dark:bg-white/5 backdrop-blur-sm border border-white/20 hover-elevate">
                    <h4 className="font-semibold mb-3">Vitamins & Minerals</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {analysis.vitamins.map((item: string, idx: number) => (
                        <div key={idx} className="text-sm p-2 bg-purple-50 dark:bg-purple-950/40 rounded">{item}</div>
                      ))}
                    </div>
                  </Card>
                )}

                {analysis.healthBenefits && (
                  <Card className="p-6 bg-white/50 dark:bg-white/5 backdrop-blur-sm border border-white/20 hover-elevate">
                    <h4 className="font-semibold mb-3">Health Benefits</h4>
                    <ul className="space-y-2">
                      {analysis.healthBenefits.map((b: string, idx: number) => (
                        <li key={idx} className="text-sm text-muted-foreground flex gap-2"><span className="text-green-500">✓</span> {b}</li>
                      ))}
                    </ul>
                  </Card>
                )}

                {analysis.healthierAlternative && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <Card className="p-6 border-2 border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/40 hover-elevate">
                      <div className="flex items-center gap-2 mb-3">
                        <Leaf className="w-5 h-5 text-green-600" />
                        <h4 className="font-semibold text-green-800 dark:text-green-300">Healthier Alternative</h4>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm text-muted-foreground line-through">{analysis.foodName}</span>
                            <ArrowRight className="w-3 h-3 text-green-500" />
                            <span className="font-semibold text-green-700 dark:text-green-400">{analysis.healthierAlternative.name}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{analysis.healthierAlternative.reason}</p>
                        </div>
                        {analysis.healthierAlternative.calories && (
                          <div className="text-right shrink-0">
                            <p className="text-xs text-muted-foreground">Calories</p>
                            <p className="font-bold text-green-600">{analysis.healthierAlternative.calories} kcal</p>
                          </div>
                        )}
                      </div>
                    </Card>
                  </motion.div>
                )}
              </div>
            )}

            {!analysis && !isLoading && (
              <Card className="p-8 bg-white/50 dark:bg-white/5 backdrop-blur-sm border border-white/20 text-center min-h-96 flex items-center justify-center">
                <div className="text-muted-foreground">
                  <Camera className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Upload a food image to see nutrition details</p>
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
