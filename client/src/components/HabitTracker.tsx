import { useState, useEffect } from "react";
import { useTodayHabits, useUpdateHabits } from "@/hooks/use-habits";
import { Droplet, Moon, Activity, Plus, Minus } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

export function HabitTracker() {
  const { data: habits, isLoading } = useTodayHabits();
  const { mutate: updateHabit } = useUpdateHabits();

  // Local state for optimistic updates
  const [water, setWater] = useState(0);
  const [sleep, setSleep] = useState(0);
  const [exercise, setExercise] = useState(0);

  useEffect(() => {
    if (habits) {
      setWater(habits.waterIntake);
      setSleep(habits.sleepHours);
      setExercise(habits.exerciseMinutes);
    }
  }, [habits]);

  const handleUpdate = (field: 'waterIntake' | 'sleepHours' | 'exerciseMinutes', val: number) => {
    if (val < 0) return;
    
    if (field === 'waterIntake') setWater(val);
    if (field === 'sleepHours') setSleep(val);
    if (field === 'exerciseMinutes') setExercise(val);

    // Debounced mutation (simplified)
    updateHabit({ [field]: val });
  };

  const HabitCard = ({ title, icon: Icon, value, goal, unit, field, color, bgClass }: any) => {
    const percentage = Math.min(100, Math.max(0, (value / goal) * 100));
    
    return (
      <div className="glass p-5 rounded-2xl flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${bgClass} text-white`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-foreground">{title}</h4>
              <p className="text-xs text-muted-foreground">{value} / {goal} {unit}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full hover:bg-black/5" onClick={() => handleUpdate(field, value - (field === 'exerciseMinutes' ? 10 : 1))}>
              <Minus className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full hover:bg-black/5" onClick={() => handleUpdate(field, value + (field === 'exerciseMinutes' ? 10 : 1))}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="h-2 w-full bg-black/5 rounded-full overflow-hidden">
          <div 
            className={`h-full ${color} transition-all duration-500 ease-out`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  };

  if (isLoading) return <div className="h-40 glass rounded-2xl animate-pulse"></div>;

  return (
    <div className="space-y-4">
      <h3 className="font-display text-xl font-bold">Daily Habit Tracker</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <HabitCard 
          title="Water" icon={Droplet} value={water} goal={8} unit="glasses" 
          field="waterIntake" color="bg-blue-500" bgClass="bg-blue-500" 
        />
        <HabitCard 
          title="Sleep" icon={Moon} value={sleep} goal={8} unit="hours" 
          field="sleepHours" color="bg-indigo-500" bgClass="bg-indigo-500" 
        />
        <HabitCard 
          title="Exercise" icon={Activity} value={exercise} goal={60} unit="mins" 
          field="exerciseMinutes" color="bg-orange-500" bgClass="bg-orange-500" 
        />
      </div>
    </div>
  );
}
