import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Crown, Zap, Copy, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const FEATURE_LABELS: Record<string, string> = {
  plan: "Wellness Plan Generator",
  chat: "AI Health Coach Chat",
  food_scanner: "Food Scanner",
  blood_pressure: "Blood Pressure Checker",
  barcode: "Barcode Scanner",
};

const FREE_LIMIT = 5;
const UPI_ID = "shankarjanamoni2006-1@okicici";
const UPI_NAME = "Shankar Janamoni";

type Plan = "daily" | "ultra";

interface Props {
  open: boolean;
  feature: string;
  usedCount: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function PaywallModal({ open, feature, usedCount, onClose, onSuccess }: Props) {
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [utrId, setUtrId] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const featureLabel = FEATURE_LABELS[feature] ?? feature;

  const copyUpi = async () => {
    await navigator.clipboard.writeText(UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async () => {
    if (!selectedPlan) return;
    const trimmedUtr = utrId.trim();
    if (trimmedUtr.length < 8) {
      toast({ title: "Invalid UTR", description: "Enter the transaction ID from your UPI app (8+ characters).", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/payment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          type: selectedPlan,
          feature: selectedPlan === "daily" ? feature : null,
          utrId: trimmedUtr,
          amountInr: selectedPlan === "daily" ? 1 : 25,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Submission failed");
      }
      toast({ title: "✅ Access Unlocked!", description: selectedPlan === "daily" ? `${featureLabel} unlocked for today.` : "Ultra subscription activated for 30 days!" });
      setUtrId("");
      setSelectedPlan(null);
      onSuccess();
    } catch (err: any) {
      toast({ title: "Submission failed", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSelectedPlan(null);
    setUtrId("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-0 shadow-2xl">
        <DialogTitle className="sr-only">Upgrade to continue</DialogTitle>

        {/* Header */}
        <div className="bg-gradient-to-br from-primary via-primary/90 to-secondary p-6 text-white">
          <div className="flex items-center gap-2 mb-1">
            <Crown className="w-5 h-5 text-yellow-300" />
            <span className="font-display font-bold text-lg">Usage Limit Reached</span>
          </div>
          <p className="text-white/80 text-sm">
            You've used <strong>{usedCount}/{FREE_LIMIT}</strong> free uses of <strong>{featureLabel}</strong>.
          </p>
          <p className="text-white/70 text-xs mt-1">Choose a plan below to keep using it.</p>
        </div>

        <div className="p-5 space-y-4 bg-white">
          {/* Plan cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Daily */}
            <button
              onClick={() => setSelectedPlan("daily")}
              className={`relative rounded-2xl border-2 p-4 text-left transition-all ${
                selectedPlan === "daily"
                  ? "border-primary bg-primary/5 shadow-md"
                  : "border-gray-100 hover:border-primary/40 bg-gray-50"
              }`}
            >
              {selectedPlan === "daily" && (
                <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-primary" />
              )}
              <Zap className="w-6 h-6 text-amber-500 mb-2" />
              <p className="font-bold text-foreground text-sm">Daily Pass</p>
              <p className="text-2xl font-display font-extrabold text-primary mt-1">₹1</p>
              <p className="text-[11px] text-muted-foreground mt-1">per day · {featureLabel} only</p>
            </button>

            {/* Ultra */}
            <button
              onClick={() => setSelectedPlan("ultra")}
              className={`relative rounded-2xl border-2 p-4 text-left transition-all ${
                selectedPlan === "ultra"
                  ? "border-secondary bg-secondary/5 shadow-md"
                  : "border-gray-100 hover:border-secondary/40 bg-gray-50"
              }`}
            >
              {selectedPlan === "ultra" && (
                <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-secondary" />
              )}
              <div className="absolute top-2 left-2 bg-gradient-to-r from-primary to-secondary text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                BEST VALUE
              </div>
              <Sparkles className="w-6 h-6 text-secondary mb-2 mt-1" />
              <p className="font-bold text-foreground text-sm">Ultra</p>
              <p className="text-2xl font-display font-extrabold text-secondary mt-1">₹25</p>
              <p className="text-[11px] text-muted-foreground mt-1">per month · all features</p>
            </button>
          </div>

          {/* Ultra features list */}
          {selectedPlan === "ultra" && (
            <div className="text-xs text-muted-foreground bg-secondary/5 rounded-xl p-3 space-y-1 border border-secondary/20">
              <p className="font-semibold text-secondary mb-1.5">Ultra includes:</p>
              {["All 5 features unlimited", "AI Chat Voice Mode", "Priority AI responses", "Upcoming features early access", "Progress analytics (30 days)"].map((f, i) => (
                <p key={i}>✓ {f}</p>
              ))}
            </div>
          )}

          <AnimatePresence>
            {selectedPlan && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="space-y-4"
              >
                {/* Payment instructions */}
                <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                  <p className="text-sm font-semibold text-foreground text-center">
                    Pay ₹{selectedPlan === "daily" ? 1 : 25} via UPI
                  </p>

                  {/* QR Code */}
                  <div className="flex justify-center">
                    <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100">
                      <img
                        src="/upi-qr.png"
                        alt="UPI QR Code"
                        className="w-40 h-40 object-contain rounded-lg"
                      />
                    </div>
                  </div>

                  {/* UPI ID */}
                  <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-muted-foreground">UPI ID</p>
                      <p className="text-sm font-bold text-foreground truncate">{UPI_ID}</p>
                    </div>
                    <button
                      onClick={copyUpi}
                      className="shrink-0 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-muted-foreground"
                    >
                      {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground text-center">Scan or copy the UPI ID · Pay using any UPI app</p>
                </div>

                {/* UTR input */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-foreground">Enter Transaction ID (UTR)</label>
                  <p className="text-xs text-muted-foreground">After paying, paste the transaction/UTR ID from your UPI app</p>
                  <Input
                    value={utrId}
                    onChange={(e) => setUtrId(e.target.value)}
                    placeholder="e.g. 407812345678"
                    className="font-mono text-sm"
                    maxLength={30}
                  />
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={submitting || utrId.trim().length < 8}
                  className="w-full h-11 font-semibold bg-gradient-to-r from-primary to-secondary text-white shadow-lg shadow-primary/25"
                >
                  {submitting ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Activating…</>
                  ) : (
                    `Confirm Payment & Unlock`
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {!selectedPlan && (
            <p className="text-center text-xs text-muted-foreground">
              Select a plan above to see payment instructions
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
