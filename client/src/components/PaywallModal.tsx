import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Crown, Zap, Copy, CheckCircle2, Loader2, Sparkles, AlertCircle, Info } from "lucide-react";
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

type Plan = "daily" | "ultra";

interface Props {
  open: boolean;
  feature: string;
  usedCount: number;
  onClose: () => void;
  onSuccess: () => void;
}

/** Returns a validation error string, or null if valid */
function validateUTR(utr: string): string | null {
  if (utr.length === 0) return null; // empty — don't show error yet
  if (!/^\d+$/.test(utr)) return "UTR must contain digits only — no letters or symbols.";
  if (utr.length < 12) return `${12 - utr.length} more digit${12 - utr.length !== 1 ? "s" : ""} needed.`;
  if (utr.length > 12) return "UTR must be exactly 12 digits.";
  // All same digit
  if (/^(\d)\1{11}$/.test(utr)) return "This doesn't look like a real transaction ID.";
  // Simple ascending/descending
  const digits = utr.split("").map(Number);
  let asc = true, desc = true;
  for (let i = 1; i < digits.length; i++) {
    if (digits[i] !== (digits[i - 1] + 1) % 10) asc = false;
    if (digits[i] !== (digits[i - 1] - 1 + 10) % 10) desc = false;
  }
  if (asc || desc) return "This doesn't look like a real transaction ID.";
  // Repeating 2-digit pattern
  if (utr === utr.substring(0, 2).repeat(6)) return "This doesn't look like a real transaction ID.";
  return null; // valid
}

export function PaywallModal({ open, feature, usedCount, onClose, onSuccess }: Props) {
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [utrId, setUtrId] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const featureLabel = FEATURE_LABELS[feature] ?? feature;
  const utrError = validateUTR(utrId);
  const utrIsValid = utrId.length === 12 && utrError === null;

  const copyUpi = async () => {
    await navigator.clipboard.writeText(UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUtrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow digits, max 12
    const val = e.target.value.replace(/\D/g, "").slice(0, 12);
    setUtrId(val);
  };

  const handleSubmit = async () => {
    if (!selectedPlan || !utrIsValid) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/payment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          type: selectedPlan,
          feature: selectedPlan === "daily" ? feature : null,
          utrId,
          amountInr: selectedPlan === "daily" ? 1 : 25,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast({
          title: "Payment not accepted",
          description: d.message || "Submission failed",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "✅ Access Unlocked!",
        description:
          selectedPlan === "daily"
            ? `${featureLabel} unlocked for today.`
            : "Ultra subscription activated for 30 days!",
      });
      setUtrId("");
      setSelectedPlan(null);
      onSuccess();
    } catch {
      toast({ title: "Network error", description: "Please try again.", variant: "destructive" });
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
            You've used <strong>{usedCount}/{FREE_LIMIT}</strong> free uses of{" "}
            <strong>{featureLabel}</strong>.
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
              {[
                "All 5 features unlimited",
                "AI Chat Voice Mode",
                "Priority AI responses",
                "Upcoming features early access",
                "Progress analytics (30 days)",
              ].map((f, i) => (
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
                      {copied ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground text-center">
                    Scan or copy the UPI ID · Pay using any UPI app
                  </p>
                </div>

                {/* UTR input */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    Enter UPI Transaction ID (UTR)
                    <span className="text-[10px] font-normal text-muted-foreground bg-gray-100 px-1.5 py-0.5 rounded-full">
                      12 digits
                    </span>
                  </label>

                  {/* Info box */}
                  <div className="flex items-start gap-2 p-2.5 bg-blue-50 rounded-xl border border-blue-100 text-xs text-blue-700">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <p>
                      After paying, open your UPI app → tap the transaction → copy the 12-digit UTR/Transaction ID.
                    </p>
                  </div>

                  <div className="relative">
                    <Input
                      value={utrId}
                      onChange={handleUtrChange}
                      placeholder="e.g. 407812345678"
                      className={`font-mono text-sm pr-10 ${
                        utrId.length > 0 && utrError
                          ? "border-red-400 focus-visible:ring-red-300"
                          : utrIsValid
                          ? "border-green-400 focus-visible:ring-green-300"
                          : ""
                      }`}
                      inputMode="numeric"
                      maxLength={12}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {utrIsValid ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : utrId.length > 0 && utrError ? (
                        <AlertCircle className="w-4 h-4 text-red-400" />
                      ) : null}
                    </div>
                  </div>

                  {/* Live digit counter / error */}
                  <div className="flex items-center justify-between">
                    {utrId.length > 0 && utrError ? (
                      <p className="text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {utrError}
                      </p>
                    ) : utrIsValid ? (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Looks good — submit to unlock
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {utrId.length}/12 digits entered
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={submitting || !utrIsValid}
                  className="w-full h-11 font-semibold bg-gradient-to-r from-primary to-secondary text-white shadow-lg shadow-primary/25 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Verifying…
                    </>
                  ) : (
                    "Confirm Payment & Unlock"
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
