import { z } from "zod";
import { Download, Share2, CheckCircle2, Moon, Activity, Flame, Utensils, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { useState } from "react";

// Simplified type based on expected structure
type PlanData = {
  dailyRoutine?: string[];
  exerciseSuggestions?: string[];
  nutritionTips?: string[];
  sleepImprovement?: string[];
  stressManagement?: string[];
};

export function PlanDisplay({ plan, showActions = true }: { plan: any, showActions?: boolean }) {
  const { toast } = useToast();
  const [isReading, setIsReading] = useState(false);
  const [audioRef] = useState(() => new Audio());
  
  // Safely cast the jsonb planData
  const data: PlanData = plan.planData || {};
  
  const handleReadReport = async () => {
    try {
      if (audioRef.src && !audioRef.paused) {
        audioRef.pause();
        setIsReading(false);
        toast({ title: "Paused", description: "Audio paused." });
        return;
      }

      setIsReading(true);
      const reportText = `Your Personalized Wellness Plan. ${
        data.dailyRoutine ? `Daily Routine: ${data.dailyRoutine.slice(0, 2).join('. ')}. ` : ''
      }${
        data.exerciseSuggestions ? `Exercise: ${data.exerciseSuggestions.slice(0, 2).join('. ')}. ` : ''
      }${
        data.nutritionTips ? `Nutrition: ${data.nutritionTips.slice(0, 2).join('. ')}. ` : ''
      }${
        data.sleepImprovement ? `Sleep: ${data.sleepImprovement.slice(0, 2).join('. ')}. ` : ''
      }${
        data.stressManagement ? `Stress Management: ${data.stressManagement.slice(0, 2).join('. ')}. ` : ''
      }`;
      
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: reportText }),
        credentials: 'include',
      });
      
      if (!res.ok) throw new Error('Failed to generate audio');
      const { audioUrl } = await res.json();
      
      audioRef.src = audioUrl;
      audioRef.onended = () => setIsReading(false);
      await audioRef.play();
      
      toast({ title: "Playing", description: "Listening to your wellness plan..." });
    } catch (err) {
      console.error("TTS Error:", err);
      toast({ title: "Error", description: "Could not read report", variant: "destructive" });
      setIsReading(false);
    }
  };

  const handleStop = () => {
    audioRef.pause();
    audioRef.src = ""; // Clear the source to fully stop
    audioRef.currentTime = 0;
    setIsReading(false);
    toast({ title: "Stopped", description: "Report reading stopped." });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/plan/${plan.shareId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied!", description: "Share this link with anyone." });
    } catch (e) {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleDownload = async () => {
    toast({ title: "Preparing Download...", description: "Generating your PDF report." });
    try {
      const html2canvas = (await import("html2canvas")).default;
      const jsPDF = (await import("jspdf")).default;
      
      const element = document.getElementById("plan-report");
      if (!element) return;

      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`AroMi-Wellness-Plan-${new Date().toISOString().split('T')[0]}.pdf`);
      toast({ title: "Download Complete", description: "Your plan has been saved as a PDF." });
    } catch (err) {
      toast({ title: "Download Failed", description: "Could not generate PDF.", variant: "destructive" });
    }
  };

  const Section = ({ title, icon: Icon, items, colorClass }: any) => {
    if (!items || items.length === 0) return null;
    // Show only first 2 items to keep it extra compact
    const displayItems = items.slice(0, 2);
    return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="glass p-3 rounded-xl border border-white/50 relative overflow-hidden"
      >
        <div className={`absolute top-0 right-0 w-20 h-20 opacity-5 rounded-bl-full ${colorClass}`}></div>
        <h3 className="font-display text-[13px] font-bold flex items-center gap-2 mb-2">
          <Icon className={`w-3.5 h-3.5 ${colorClass.split(' ')[0]}`} />
          {title}
        </h3>
        <ul className="space-y-1.5">
          {displayItems.map((item: string, idx: number) => {
            // Keep only the first 80 characters of each item for brevity
            const shortItem = item.length > 80 ? item.substring(0, 80) + '...' : item;
            return (
              <li key={idx} className="flex items-start gap-1.5 text-[11px] text-muted-foreground leading-tight">
                <CheckCircle2 className="w-3 h-3 text-primary/60 shrink-0 mt-0.5" />
                <span>{shortItem}</span>
              </li>
            );
          })}
        </ul>
        {items.length > 2 && (
          <p className="text-[10px] text-primary/70 mt-1.5 italic font-medium">+{items.length - 2} more insights</p>
        )}
      </motion.div>
    );
  };

  return (
    <div className="space-y-6">
      {showActions && (
        <div className="flex flex-wrap justify-end gap-3 mb-4">
          <Button 
            variant="outline" 
            className="glass bg-white/50 hover:bg-white/80 hover-elevate" 
            onClick={handleReadReport}
          >
            <Volume2 className="w-4 h-4 mr-2" />
            {isReading ? "Playing..." : "Read Report"}
          </Button>
          {isReading && (
            <Button 
              variant="outline" 
              className="glass bg-red-100/80 text-red-600 hover:bg-red-200/80 hover-elevate" 
              onClick={handleStop}
            >
              Stop
            </Button>
          )}
          <Button variant="outline" className="glass bg-white/50 hover:bg-white/80 hover-elevate" onClick={handleShare}>
            <Share2 className="w-4 h-4 mr-2" />
            Share Link
          </Button>
          <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 hover-elevate" onClick={handleDownload}>
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
        </div>
      )}

      <div id="plan-report" className="space-y-4 bg-white/30 rounded-2xl p-3 sm:p-4">
        <div className="text-center mb-6 pt-2">
          <h2 className="font-display text-2xl font-bold text-foreground">Your Wellness Plan</h2>
          <p className="text-xs text-muted-foreground mt-1">Quick guide for your health journey</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Section 
            title="Daily Routine" 
            icon={CheckCircle2} 
            items={data.dailyRoutine || ["Wake up at 7:00 AM", "Drink a glass of water", "15 mins meditation"]} 
            colorClass="text-blue-500 bg-blue-500" 
          />
          <Section 
            title="Exercise Plan" 
            icon={Activity} 
            items={data.exerciseSuggestions || ["30 mins brisk walking", "Core strengthening twice a week"]} 
            colorClass="text-orange-500 bg-orange-500" 
          />
          <Section 
            title="Nutrition & Diet" 
            icon={Utensils} 
            items={data.nutritionTips || ["Increase protein intake", "Eat more leafy greens"]} 
            colorClass="text-green-500 bg-green-500" 
          />
          <Section 
            title="Sleep Optimization" 
            icon={Moon} 
            items={data.sleepImprovement || ["No screens 1hr before bed", "Keep room cool and dark"]} 
            colorClass="text-indigo-500 bg-indigo-500" 
          />
          <Section 
            title="Stress Management" 
            icon={Flame} 
            items={data.stressManagement || ["Deep breathing exercises", "Journaling in the evening"]} 
            colorClass="text-purple-500 bg-purple-500" 
          />
        </div>
      </div>
    </div>
  );
}
