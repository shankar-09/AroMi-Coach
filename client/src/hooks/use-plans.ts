import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

type PlanInput = z.infer<typeof api.plans.generate.input>;
type WellnessPlan = z.infer<typeof api.plans.generate.responses[201]>;

export class PaywallError extends Error {
  feature: string;
  used: number;
  constructor(feature: string, used: number) {
    super("Usage limit reached");
    this.name = "PaywallError";
    this.feature = feature;
    this.used = used;
  }
}

export function useLatestPlan() {
  return useQuery<WellnessPlan | null>({
    queryKey: [api.plans.getLatest.path],
    queryFn: async () => {
      const res = await fetch(api.plans.getLatest.path, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch plan");
      return api.plans.getLatest.responses[200].parse(await res.json());
    },
  });
}

export function useSharedPlan(shareId: string) {
  return useQuery<WellnessPlan | null>({
    queryKey: [api.plans.getByShareId.path, shareId],
    queryFn: async () => {
      const url = buildUrl(api.plans.getByShareId.path, { shareId });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch shared plan");
      return api.plans.getByShareId.responses[200].parse(await res.json());
    },
    enabled: !!shareId,
  });
}

export function useGeneratePlan() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: PlanInput) => {
      const res = await fetch(api.plans.generate.path, {
        method: api.plans.generate.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (res.status === 402) {
        const d = await res.json().catch(() => ({}));
        throw new PaywallError(d.feature ?? "plan", d.used ?? 5);
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to generate plan");
      }
      return api.plans.generate.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.setQueryData([api.plans.getLatest.path], data);
      toast({
        title: "Plan Generated!",
        description: "AroMi AI has created your personalized wellness plan.",
      });
    },
    onError: (err: Error) => {
      if (err.name === "PaywallError") return; // handled at call-site
      toast({ title: "Generation failed", description: err.message, variant: "destructive" });
    },
  });
}
