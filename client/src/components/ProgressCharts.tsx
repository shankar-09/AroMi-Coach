import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { HabitLog } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Loader2, TrendingUp, Droplet, Moon, Activity, BarChart2 } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart, Area,
  BarChart, Bar,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip,
  Legend,
} from "recharts";

// Goals for each metric
const GOALS = { water: 8, sleep: 8, exercise: 60 };

// Short weekday labels
function formatDay(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

// Build a full 7-day series, filling 0 for missing days
function buildWeekSeries(logs: HabitLog[]) {
  const map: Record<string, HabitLog> = {};
  logs.forEach((l) => (map[l.date] = l));
  const days: {
    day: string; date: string;
    water: number; sleep: number; exercise: number;
    waterPct: number; sleepPct: number; exercisePct: number;
  }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const log = map[dateStr];
    const water = log?.waterIntake ?? 0;
    const sleep = log?.sleepHours ?? 0;
    const exercise = log?.exerciseMinutes ?? 0;
    days.push({
      day: formatDay(dateStr),
      date: dateStr,
      water, sleep, exercise,
      waterPct: Math.min(100, Math.round((water / GOALS.water) * 100)),
      sleepPct: Math.min(100, Math.round((sleep / GOALS.sleep) * 100)),
      exercisePct: Math.min(100, Math.round((exercise / GOALS.exercise) * 100)),
    });
  }
  return days;
}

// Custom tooltip for area/bar charts
function HabitTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 shadow-lg rounded-xl p-3 text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium text-foreground">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

// Stat summary pill
function StatPill({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) {
  const pct = Math.min(100, Math.round((value / goal) * 100));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground">{value}<span className="text-muted-foreground font-normal"> / {goal} {unit}</span></span>
      </div>
      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ProgressCharts() {
  const [activeChart, setActiveChart] = useState<"area" | "bar" | "radar">("area");

  const { data: logs = [], isLoading } = useQuery<HabitLog[]>({
    queryKey: ["/api/habits/weekly"],
  });

  const series = useMemo(() => buildWeekSeries(logs), [logs]);

  // Today's entry for the summary row
  const todayStr = new Date().toISOString().split("T")[0];
  const today = series.find((d) => d.date === todayStr) ?? series[series.length - 1];

  // 7-day averages
  const avg = useMemo(() => {
    const filled = series.filter((d) => d.water > 0 || d.sleep > 0 || d.exercise > 0);
    const n = filled.length || 1;
    return {
      water: +(filled.reduce((s, d) => s + d.water, 0) / n).toFixed(1),
      sleep: +(filled.reduce((s, d) => s + d.sleep, 0) / n).toFixed(1),
      exercise: +(filled.reduce((s, d) => s + d.exercise, 0) / n).toFixed(1),
    };
  }, [series]);

  // Radar data — today vs goal
  const radarData = [
    { metric: "Water", value: today?.waterPct ?? 0, fullMark: 100 },
    { metric: "Sleep", value: today?.sleepPct ?? 0, fullMark: 100 },
    { metric: "Exercise", value: today?.exercisePct ?? 0, fullMark: 100 },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-bold flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          Progress Charts
        </h3>
        {/* Chart type switcher */}
        <div className="flex gap-1 bg-black/5 rounded-xl p-1">
          {(["area", "bar", "radar"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setActiveChart(type)}
              className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-all ${
                activeChart === type
                  ? "bg-white shadow text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {type === "area" ? "Trend" : type === "bar" ? "Daily" : "Today"}
            </button>
          ))}
        </div>
      </div>

      {/* Today summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3 bg-blue-50/60 border border-blue-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2">
            <Droplet className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-semibold text-blue-700">Today's Water</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{today?.water ?? 0}<span className="text-sm font-normal text-blue-400 ml-1">/ 8 gl</span></p>
          <StatPill label="" value={today?.water ?? 0} goal={8} unit="" color="bg-blue-400" />
        </Card>
        <Card className="p-3 bg-indigo-50/60 border border-indigo-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2">
            <Moon className="w-4 h-4 text-indigo-500" />
            <span className="text-xs font-semibold text-indigo-700">Today's Sleep</span>
          </div>
          <p className="text-2xl font-bold text-indigo-600">{today?.sleep ?? 0}<span className="text-sm font-normal text-indigo-400 ml-1">/ 8 hrs</span></p>
          <StatPill label="" value={today?.sleep ?? 0} goal={8} unit="" color="bg-indigo-400" />
        </Card>
        <Card className="p-3 bg-orange-50/60 border border-orange-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2">
            <Activity className="w-4 h-4 text-orange-500" />
            <span className="text-xs font-semibold text-orange-700">Today's Exercise</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">{today?.exercise ?? 0}<span className="text-sm font-normal text-orange-400 ml-1">/ 60 min</span></p>
          <StatPill label="" value={today?.exercise ?? 0} goal={60} unit="" color="bg-orange-400" />
        </Card>
      </div>

      {/* Interactive Chart */}
      <Card className="p-5 bg-white/60 backdrop-blur-sm border border-white/30 shadow-sm">
        {activeChart === "area" && (
          <>
            <p className="text-sm font-semibold text-foreground mb-1">7-Day Habit Trend</p>
            <p className="text-xs text-muted-foreground mb-4">% of daily goal reached each day</p>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={series} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradWater" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradSleep" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradExercise" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<HabitTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="waterPct" name="Water" stroke="#3b82f6" strokeWidth={2} fill="url(#gradWater)" dot={{ r: 3, fill: "#3b82f6" }} activeDot={{ r: 5 }} />
                <Area type="monotone" dataKey="sleepPct" name="Sleep" stroke="#6366f1" strokeWidth={2} fill="url(#gradSleep)" dot={{ r: 3, fill: "#6366f1" }} activeDot={{ r: 5 }} />
                <Area type="monotone" dataKey="exercisePct" name="Exercise" stroke="#f97316" strokeWidth={2} fill="url(#gradExercise)" dot={{ r: 3, fill: "#f97316" }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </>
        )}

        {activeChart === "bar" && (
          <>
            <p className="text-sm font-semibold text-foreground mb-1">Daily Habit Breakdown</p>
            <p className="text-xs text-muted-foreground mb-4">Actual values per day this week</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={series} margin={{ top: 5, right: 10, left: -20, bottom: 0 }} barGap={2} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<HabitTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="water" name="Water (glasses)" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="sleep" name="Sleep (hrs)" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="exercise" name="Exercise (min)" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </>
        )}

        {activeChart === "radar" && (
          <>
            <p className="text-sm font-semibold text-foreground mb-1">Today's Goal Completion</p>
            <p className="text-xs text-muted-foreground mb-2">How close you are to each daily goal</p>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fontWeight: 600 }} />
                <Radar
                  name="Today"
                  dataKey="value"
                  stroke="#7c3aed"
                  fill="#7c3aed"
                  fillOpacity={0.2}
                  strokeWidth={2}
                  dot={{ r: 4, fill: "#7c3aed" }}
                />
                <Tooltip
                  formatter={(v: any) => [`${v}%`, "Goal completion"]}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #f0f0f0" }}
                />
              </RadarChart>
            </ResponsiveContainer>
            {/* 7-day averages summary */}
            <div className="mt-3 border-t border-gray-100 pt-3 space-y-2">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">7-Day Averages</p>
              <StatPill label="💧 Water" value={avg.water} goal={GOALS.water} unit="gl" color="bg-blue-400" />
              <StatPill label="🌙 Sleep" value={avg.sleep} goal={GOALS.sleep} unit="hrs" color="bg-indigo-400" />
              <StatPill label="🏃 Exercise" value={avg.exercise} goal={GOALS.exercise} unit="min" color="bg-orange-400" />
            </div>
          </>
        )}
      </Card>

      {/* 7-day avg strip */}
      {activeChart !== "radar" && (
        <Card className="p-4 bg-white/50 border border-white/20 shadow-sm">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <BarChart2 className="w-3.5 h-3.5" /> 7-Day Averages
          </p>
          <div className="space-y-2">
            <StatPill label="💧 Water" value={avg.water} goal={GOALS.water} unit="glasses/day" color="bg-blue-400" />
            <StatPill label="🌙 Sleep" value={avg.sleep} goal={GOALS.sleep} unit="hrs/day" color="bg-indigo-400" />
            <StatPill label="🏃 Exercise" value={avg.exercise} goal={GOALS.exercise} unit="min/day" color="bg-orange-400" />
          </div>
        </Card>
      )}
    </div>
  );
}
