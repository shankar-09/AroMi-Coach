import { createContext, useContext, useState, ReactNode } from "react";
import { PaywallModal } from "@/components/PaywallModal";

interface PaywallState {
  open: boolean;
  feature: string;
  usedCount: number;
  onSuccess?: () => void;
}

interface PaywallContextType {
  triggerPaywall: (feature: string, usedCount: number, onSuccess?: () => void) => void;
  /** Call this after a successful API response to invalidate cached usage */
}

const PaywallContext = createContext<PaywallContextType>({
  triggerPaywall: () => {},
});

export function PaywallProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PaywallState>({
    open: false,
    feature: "",
    usedCount: 0,
  });

  const triggerPaywall = (feature: string, usedCount: number, onSuccess?: () => void) => {
    setState({ open: true, feature, usedCount, onSuccess });
  };

  const handleClose = () => setState(s => ({ ...s, open: false }));

  const handleSuccess = () => {
    setState(s => ({ ...s, open: false }));
    state.onSuccess?.();
  };

  return (
    <PaywallContext.Provider value={{ triggerPaywall }}>
      {children}
      <PaywallModal
        open={state.open}
        feature={state.feature}
        usedCount={state.usedCount}
        onClose={handleClose}
        onSuccess={handleSuccess}
      />
    </PaywallContext.Provider>
  );
}

export function usePaywall() {
  return useContext(PaywallContext);
}

/** Helper: call after a fetch that might return 402. Returns true if paywall was shown. */
export async function handleUsageLimit(
  res: Response,
  triggerPaywall: (feature: string, usedCount: number, onSuccess?: () => void) => void,
  onSuccess?: () => void
): Promise<boolean> {
  if (res.status === 402) {
    const data = await res.json().catch(() => ({}));
    triggerPaywall(data.feature ?? "feature", data.used ?? 5, onSuccess);
    return true;
  }
  return false;
}
