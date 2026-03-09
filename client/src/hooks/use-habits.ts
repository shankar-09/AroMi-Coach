import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

type HabitLog = z.infer<typeof api.habits.getToday.responses[200]>;
type HabitUpdateInput = z.infer<typeof api.habits.update.input>;

export function useTodayHabits() {
  return useQuery<HabitLog | null>({
    queryKey: [api.habits.getToday.path],
    queryFn: async () => {
      const res = await fetch(api.habits.getToday.path, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch habits");
      return api.habits.getToday.responses[200].parse(await res.json());
    },
  });
}

export function useUpdateHabits() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: HabitUpdateInput) => {
      const res = await fetch(api.habits.update.path, {
        method: api.habits.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update habits");
      return api.habits.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.setQueryData([api.habits.getToday.path], data);
    },
  });
}
