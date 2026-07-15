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
import {
  Loader2, Wand2, Crown, Zap, Flame, Droplets, Wind,
  HeartPulse, Brain, Dumbbell, Moon, Apple, AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const planSchema = z.object({
  age: z.coerce.number().min(1, "Required").max(120),
  weight: z.coerce.number().min(1, "Required"),
  sleepHours: z.coerce.number().min(0, "Required").max(24),
  exerciseLevel: z.string().min(1, "Required"),
  stressLevel: z.string().min(1, "Required"),
  healthGoal: z.string().min(1, "Required"),
});

const EMERGENCY_TIPS = [
  { icon: Wind, label: "Calm Breathing", tip: "Inhale 4s · Hold 4s · Exhale 6s. Repeat 5×.", color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
  { icon: Droplets, label: "Headache Relief", tip: "Drink 2 glasses of water, apply cold cloth to forehead.", color: "text-cyan-500", bg: "bg-cyan-50 dark:bg-cyan-950/40" },
  { icon: Brain, label: "Stress Reset", tip: "Step outside for 5 mins. Nature reduces cortisol by 21%.", color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950/40" },
  { icon: Moon, label: "Better Sleep", tip: "Dim lights 1hr before bed. Keep room at 18–20°C.", color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-950/40" },
  { icon: Apple, label: "Energy Boost", tip: "Eat a banana + handful of nuts instead of coffee.", color: "text-green-500", bg: "bg-green-50 dark:bg-green-950/40" },
  { icon: Dumbbell, label: "Desk Stretch", tip: "Every hour: 10 shoulder rolls + 10 neck tilts each side.", color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-950/40" },
];

function AroMiScoreCard() {
  const { data, isLoading } = useQuery<{ score: number; breakdown: Record<string, number>; streak: number }>({
    queryKey: ['/api/habits/score'],
  });

  if (isLoading) return <div className="glass-card p-6 h-40 animate-pulse rounded-2xl" />;

  const score = data?.score ?? 0;
  const streak = data?.streak ?? 0;
  const breakdown = data?.breakdown ?? {};

  const scoreColor = score >= 70 ? "text-green-500" : score >= 40 ? "text-amber-500" : score > 0 ? "text-red-500" : "text-muted-foreground";
  const ringColor = score >= 70 ? "#22c55e" : score >= 40 ? "#f59e0b" : score > 0 ? "#ef4444" : "#94a3b8";
  const circumference = 2 * Math.PI * 44;
  const dashOffset = score === 0 ? circumference : circumference - (Math.max(2, score) / 100) * circumference;
  const isEmpty = score === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6"
      data-testid="card-aromi-score"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display font-bold text-lg text-foreground">AroMi Score</h3>
          <p className="text-xs text-muted-foreground">Today's wellness rating</p>
        </div>
        {streak > 0 ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="text-sm font-bold text-orange-600 dark:text-orange-400" data-testid="text-streak">{streak} day{streak !== 1 ? 's' : ''}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/30 border border-border/40">
            <Flame className="w-4 h-4 text-muted-foreground/50" />
            <span className="text-sm text-muted-foreground">No streak yet</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-6">
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/20" />
            <circle
              cx="50" cy="50" r="44" fill="none"
              stroke={ringColor} strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 1.2s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-display font-bold leading-none ${scoreColor}`} data-testid="text-score">{score}</span>
            <span className="text-[10px] text-muted-foreground">/100</span>
          </div>
        </div>

        <div className="flex-1">
          {isEmpty ? (
            <p className="text-xs text-muted-foreground leading-relaxed">Log your habits below — water, sleep & exercise — to start building your score today.</p>
          ) : (
            <div className="space-y-2">
              {[
                { label: "Hydration", val: breakdown.water ?? 0, max: 30, color: "bg-blue-400" },
                { label: "Sleep", val: breakdown.sleep ?? 0, max: 30, color: "bg-indigo-400" },
                { label: "Exercise", val: breakdown.exercise ?? 0, max: 20, color: "bg-orange-400" },
                { label: "Streak", val: breakdown.streak ?? 0, max: 20, color: "bg-green-400" },
              ].map(({ label, val, max, color }) => (
                <div key={label}>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium text-foreground">{val}/{max}</span>
                  </div>
                  <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
                    <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${(val / max) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function EmergencyTipsCard() {
  const [expanded, setExpanded] = useState<number | null>(null);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass-card p-6"
      data-testid="card-health-tips"
    >
      <div className="flex items-center gap-2 mb-4">
        <AlertCircle className="w-5 h-5 text-primary" />
        <h3 className="font-display font-bold text-lg text-foreground">Quick Health Tips</h3>
        <span className="ml-auto text-xs text-muted-foreground">Tap any tip</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {EMERGENCY_TIPS.map(({ icon: Icon, label, tip, color, bg }, i) => (
          <button
            key={i}
            data-testid={`button-tip-${i}`}
            onClick={() => setExpanded(expanded === i ? null : i)}
            className={`text-left p-3 rounded-xl border transition-all duration-200 ${
              expanded === i
                ? "border-primary/30 shadow-sm"
                : "border-transparent hover:border-primary/20"
            } ${bg}`}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <Icon className={`w-4 h-4 ${color} shrink-0`} />
              <p className="text-xs font-semibold text-foreground leading-tight">{label}</p>
            </div>
            <div className="overflow-hidden">
              <AnimatePresence initial={false}>
                {expanded === i && (
                  <motion.p
                    key="tip"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="text-[11px] text-muted-foreground leading-relaxed pt-1"
                  >
                    {tip}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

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
  if (!user) return null;

  const needsPlan = !latestPlan || showForm;

  return (
    <div className="min-h-screen flex flex-col pb-20">
      <Navbar />

      <main className="flex-1 pt-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-8">

        {/* Greeting */}
        <div>
          <h1 className="text-3xl font-display font-bold mb-1">Hello, {user.email.split('@')[0]}! 👋</h1>
          <p className="text-muted-foreground text-sm">Here's your wellness overview for today.</p>
        </div>

        {/* Score + Tips row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AroMiScoreCard />
          <EmergencyTipsCard />
        </div>

        {/* Usage Status Banner */}
        {usageData && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-primary/5 to-secondary/5 border border-primary/10">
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
                    data-testid={`status-usage-${key}`}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                      isFull
                        ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:border-red-800"
                        : remaining <= 2
                        ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800"
                        : "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:border-green-800"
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

        {/* Habit Tracker */}
        <HabitTracker />

        {/* Progress Charts */}
        <ProgressCharts />

        {/* Wellness Plan */}
        <AnimatePresence mode="wait">
          {needsPlan ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card p-6 md:p-8 border border-white/50 dark:border-white/10"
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
