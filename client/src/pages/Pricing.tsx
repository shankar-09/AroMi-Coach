import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { usePaywall } from "@/hooks/use-paywall";
import { useLocation } from "wouter";
import {
  Crown, Zap, Sparkles, CheckCircle2, Camera, Heart,
  ScanBarcode, Brain, MessageCircle, Activity
} from "lucide-react";
import { motion } from "framer-motion";

const FREE_FEATURES = [
  { icon: Brain, label: "AI Wellness Plan", count: "5 free" },
  { icon: MessageCircle, label: "AI Health Chat", count: "5 free" },
  { icon: Camera, label: "Food Scanner", count: "5 free" },
  { icon: Heart, label: "BP Checker", count: "5 free" },
  { icon: ScanBarcode, label: "Barcode Scanner", count: "5 free" },
];

const ULTRA_PERKS = [
  "All 5 AI features — unlimited use",
  "AI Chat with voice mode",
  "Priority AI responses",
  "PDF download for wellness plans",
  "30-day progress analytics",
  "Early access to new features",
];

const DAILY_FEATURES = [
  { id: "plan", label: "Wellness Plan", icon: Brain },
  { id: "chat", label: "AI Chat", icon: MessageCircle },
  { id: "food_scanner", label: "Food Scanner", icon: Camera },
  { id: "blood_pressure", label: "BP Checker", icon: Heart },
  { id: "barcode", label: "Barcode Scanner", icon: ScanBarcode },
];

export function Pricing() {
  const { user } = useAuth();
  const { triggerPaywall } = usePaywall();
  const [, setLocation] = useLocation();
  const [selectedFeature, setSelectedFeature] = useState("plan");

  const handleUpgrade = (type: "daily" | "ultra") => {
    if (!user) { setLocation("/register"); return; }
    if (type === "ultra") {
      triggerPaywall("plan", 5, () => {});
    } else {
      triggerPaywall(selectedFeature, 5, () => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-violet-50/60 dark:from-violet-950/20 to-white dark:to-transparent">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12 pt-28">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-4">
            <Crown className="w-4 h-4" /> Simple, transparent pricing
          </div>
          <h1 className="text-4xl sm:text-5xl font-display font-bold text-foreground mb-3">
            Start free. Upgrade when you need it.
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Every feature gives you 5 free uses. Pay only when you want more — no subscriptions required.
          </p>
        </motion.div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">

          {/* Free Plan */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="h-full rounded-2xl border-2 border-border bg-white dark:bg-slate-900 p-6 flex flex-col">
              <div className="mb-4">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                  <Activity className="w-5 h-5 text-slate-500" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Free</h2>
                <p className="text-3xl font-display font-extrabold text-foreground mt-1">₹0</p>
                <p className="text-sm text-muted-foreground">forever</p>
              </div>
              <ul className="space-y-3 flex-1 mb-6">
                {FREE_FEATURES.map(({ icon: Icon, label, count }) => (
                  <li key={label} className="flex items-center gap-3 text-sm">
                    <Icon className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-foreground flex-1">{label}</span>
                    <span className="text-xs font-semibold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">{count}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => !user && setLocation("/register")}
                data-testid="button-free-plan"
              >
                {user ? "Current Plan" : "Get Started Free"}
              </Button>
            </div>
          </motion.div>

          {/* Daily Pass */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="h-full rounded-2xl border-2 border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/30 p-6 flex flex-col">
              <div className="mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mb-3">
                  <Zap className="w-5 h-5 text-amber-500" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Daily Pass</h2>
                <p className="text-3xl font-display font-extrabold text-amber-600 dark:text-amber-400 mt-1">₹1</p>
                <p className="text-sm text-muted-foreground">per feature · per day</p>
              </div>

              <p className="text-sm text-muted-foreground mb-3">Pick the feature you need for today:</p>
              <div className="space-y-2 mb-5 flex-1">
                {DAILY_FEATURES.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setSelectedFeature(id)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                      selectedFeature === id
                        ? "border-amber-400 dark:border-amber-500 bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300"
                        : "border-border bg-white dark:bg-slate-800 text-muted-foreground hover:border-amber-300"
                    }`}
                    data-testid={`button-daily-feature-${id}`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                    {selectedFeature === id && <CheckCircle2 className="w-3.5 h-3.5 ml-auto text-amber-500" />}
                  </button>
                ))}
              </div>

              <Button
                onClick={() => handleUpgrade("daily")}
                className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold shadow-lg shadow-amber-500/20"
                data-testid="button-buy-daily"
              >
                <Zap className="w-4 h-4 mr-2" />
                Buy Daily Pass — ₹1
              </Button>
            </div>
          </motion.div>

          {/* Ultra */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <div className="h-full rounded-2xl border-2 border-primary bg-gradient-to-b from-primary/5 to-secondary/5 dark:from-primary/10 dark:to-secondary/10 p-6 flex flex-col relative overflow-hidden">
              <div className="absolute top-4 right-4 bg-gradient-to-r from-primary to-secondary text-white text-[10px] font-bold px-2 py-1 rounded-full">
                BEST VALUE
              </div>
              <div className="mb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                  <Sparkles className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Ultra</h2>
                <p className="text-3xl font-display font-extrabold text-primary mt-1">₹25</p>
                <p className="text-sm text-muted-foreground">per month · all features unlimited</p>
              </div>

              <ul className="space-y-3 flex-1 mb-6">
                {ULTRA_PERKS.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground">{perk}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handleUpgrade("ultra")}
                className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white font-semibold shadow-lg shadow-primary/25"
                data-testid="button-buy-ultra"
              >
                <Crown className="w-4 h-4 mr-2" />
                Upgrade to Ultra — ₹25/mo
              </Button>
            </div>
          </motion.div>
        </div>

        {/* How payment works */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="bg-white dark:bg-slate-900 border border-border rounded-2xl p-8 mb-8"
        >
          <h3 className="text-xl font-bold text-foreground mb-2 text-center">How payment works</h3>
          <p className="text-muted-foreground text-center text-sm mb-8">Simple UPI payment — no credit card or account needed</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { step: "1", title: "Choose a plan", desc: "Pick Daily Pass (₹1/feature) or Ultra (₹25/mo all-in)." },
              { step: "2", title: "Pay via UPI", desc: "Scan the QR code or copy the UPI ID and pay from any UPI app." },
              { step: "3", title: "Enter UTR & unlock", desc: "Paste the 12-digit transaction ID from your UPI app and get instant access." },
            ].map(({ step, title, desc }) => (
              <div key={step} className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-lg flex items-center justify-center mx-auto mb-3">{step}</div>
                <h4 className="font-semibold text-foreground mb-1">{title}</h4>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* FAQ */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          className="text-center text-sm text-muted-foreground"
        >
          <p>Questions? Your access is activated instantly after UTR verification.</p>
          <p className="mt-1">No recurring charges — Daily Pass lasts 24 hrs, Ultra lasts 30 days from payment date.</p>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
