import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { ChatWidget } from "@/components/ChatWidget";
import { HabitTracker } from "@/components/HabitTracker";
import { ProgressCharts } from "@/components/ProgressCharts";
import { PlanDisplay } from "@/components/PlanDisplay";
import { useAuth } from "@/hooks/use-auth";
import { useLatestPlan, useGeneratePlan, PaywallError } from "@/hooks/use-plans";
import { usePaywall } from "@/hooks/use-paywall";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Wand2, Crown, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const planSchema = z.object({
  age: z.coerce.number().min(1, "Required").max(120),
  weight: z.coerce.number().min(1, "Required"),
  sleepHours: z.coerce.number().min(0, "Required").max(24),
  exerciseLevel: z.string().min(1, "Required"),
  stressLevel: z.string().min(1, "Required"),
  healthGoal: z.string().min(1, "Required"),
});

export function Dashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: latestPlan, isLoading: planLoading } = useLatestPlan();
  const { mutate: generatePlan, isPending: isGenerating } = useGeneratePlan();
  const { triggerPaywall } = usePaywall();
  const { data: usageData } = useQuery<{ usageMap: Record<string, number>; limit: number }>({
    queryKey: ['/api/usage/status'],
    queryFn: async () => {
      const res = await fetch('/api/usage/status', { credentials: 'include' });
      if (!res.ok) return { usageMap: {}, limit: 5 };
      return res.json();
    },
  });

  const [showForm, setShowForm] = useState(false);
  const [pendingPlanData, setPendingPlanData] = useState<z.infer<typeof planSchema> | null>(null);

  const { register, handleSubmit, control, formState: { errors } } = useForm<z.infer<typeof planSchema>>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      exerciseLevel: "Moderate",
      stressLevel: "Medium",
      healthGoal: "Fitness"
    }
  });

  const runGenerate = (data: z.infer<typeof planSchema>) => {
    generatePlan(data, {
      onSuccess: () => { setShowForm(false); setPendingPlanData(null); },
      onError: (err: any) => {
        if (err instanceof PaywallError) {
          setPendingPlanData(data);
          triggerPaywall(err.feature, err.used, () => runGenerate(data));
        }
      }
    });
  };

  const onSubmit = (data: z.infer<typeof planSchema>) => runGenerate(data);

  if (authLoading || planLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!user) return null; // Protected route handles redirect in App.tsx

  const needsPlan = !latestPlan || showForm;

  return (
    <div className="min-h-screen flex flex-col pb-20">
      <Navbar />
      
      <main className="flex-1 pt-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-10">
        
        {/* Top Section: Greeting & Habit Tracker */}
        <div>
          <h1 className="text-3xl font-display font-bold mb-4">Hello, {user.email.split('@')[0]}!</h1>

          {/* Usage Status Banner */}
          {usageData && (
            <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-primary/5 to-secondary/5 border border-primary/10">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Free Usage Remaining</span>
                <span className="text-xs text-muted-foreground ml-auto">5 uses per feature free · then ₹1/day or ₹25/mo Ultra</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "plan", label: "Plan" },
                  { key: "chat", label: "Chat" },
                  { key: "food_scanner", label: "Food" },
                  { key: "blood_pressure", label: "BP Checker" },
                  { key: "barcode", label: "Barcode" },
                ].map(({ key, label }) => {
                  const used = usageData.usageMap[key] ?? 0;
                  const remaining = Math.max(0, usageData.limit - used);
                  const isFull = remaining === 0;
                  return (
                    <div
                      key={key}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                        isFull
                          ? "bg-red-50 text-red-600 border-red-200"
                          : remaining <= 2
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-green-50 text-green-700 border-green-200"
                      }`}
                    >
                      {isFull ? <Crown className="w-3 h-3" /> : <span className="w-3 h-3 text-center leading-none">{remaining}</span>}
                      {label}
                      {isFull && <span className="text-[10px] font-normal opacity-75">Locked</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <HabitTracker />
        </div>

        {/* Progress Charts */}
        <ProgressCharts />

        {/* Content Section: Plan Generator OR Plan Display */}
        <AnimatePresence mode="wait">
          {needsPlan ? (
            <motion.div 
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card p-6 md:p-8 border border-white/50"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-display font-bold flex items-center gap-2">
                    <Wand2 className="w-6 h-6 text-primary" /> Generate Wellness Plan
                  </h2>
                  <p className="text-muted-foreground mt-1">Tell us a bit about yourself so AroMi AI can craft your perfect routine.</p>
                </div>
                {latestPlan && (
                  <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                )}
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label>Age</Label>
                    <Input type="number" placeholder="e.g. 28" {...register("age")} className="bg-white/50 border-white/60 h-11" />
                    {errors.age && <p className="text-xs text-destructive">{errors.age.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Weight (kg/lbs)</Label>
                    <Input type="number" placeholder="e.g. 70" {...register("weight")} className="bg-white/50 border-white/60 h-11" />
                    {errors.weight && <p className="text-xs text-destructive">{errors.weight.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Average Sleep (Hours)</Label>
                    <Input type="number" placeholder="e.g. 6" {...register("sleepHours")} className="bg-white/50 border-white/60 h-11" />
                    {errors.sleepHours && <p className="text-xs text-destructive">{errors.sleepHours.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>Exercise Level</Label>
                    <Controller name="exerciseLevel" control={control} render={({ field }) => (
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger className="bg-white/50 border-white/60 h-11"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="None">None</SelectItem>
                          <SelectItem value="Light">Light</SelectItem>
                          <SelectItem value="Moderate">Moderate</SelectItem>
                          <SelectItem value="Heavy">Heavy</SelectItem>
                        </SelectContent>
                      </Select>
                    )} />
                  </div>

                  <div className="space-y-2">
                    <Label>Stress Level</Label>
                    <Controller name="stressLevel" control={control} render={({ field }) => (
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger className="bg-white/50 border-white/60 h-11"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">Low</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="High">High</SelectItem>
                        </SelectContent>
                      </Select>
                    )} />
                  </div>

                  <div className="space-y-2">
                    <Label>Primary Health Goal</Label>
                    <Controller name="healthGoal" control={control} render={({ field }) => (
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger className="bg-white/50 border-white/60 h-11"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Weight loss">Weight loss</SelectItem>
                          <SelectItem value="Fitness">Fitness</SelectItem>
                          <SelectItem value="Better sleep">Better sleep</SelectItem>
                          <SelectItem value="Stress reduction">Stress reduction</SelectItem>
                        </SelectContent>
                      </Select>
                    )} />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isGenerating}
                  className="w-full md:w-auto px-8 h-12 text-base font-semibold bg-gradient-to-r from-primary to-primary/90 shadow-lg shadow-primary/25 hover-elevate"
                >
                  {isGenerating ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Analyzing data...</>
                  ) : "Generate AI Plan"}
                </Button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="plan"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex justify-between items-end mb-4">
                <h2 className="text-2xl font-display font-bold">Current Plan</h2>
                <Button variant="outline" className="glass bg-white/50 hover:bg-white/80" onClick={() => setShowForm(true)}>
                  Regenerate
                </Button>
              </div>
              <PlanDisplay plan={latestPlan!} />
            </motion.div>
          )}
        </AnimatePresence>

      </main>
      
      <ChatWidget />
    </div>
  );
}
