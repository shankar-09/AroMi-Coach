import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

type ChatInput = z.infer<typeof api.chat.send.input>;
type ChatResponse = z.infer<typeof api.chat.send.responses[200]>;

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

export function useChat() {
  return useMutation({
    mutationFn: async (data: ChatInput) => {
      const res = await fetch(api.chat.send.path, {
        method: api.chat.send.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (res.status === 402) {
        const d = await res.json().catch(() => ({}));
        throw new PaywallError(d.feature ?? "chat", d.used ?? 5);
      }
      if (!res.ok) {
        throw new Error("Failed to get response from AroMi AI");
      }
      return api.chat.send.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      if (data.audioUrl) {
        try {
          const audio = new Audio(data.audioUrl);
          audio.play().catch((e) => console.error("Auto-play blocked:", e));
        } catch (error) {
          console.error("Failed to play audio:", error);
        }
      }
    },
  });
}
