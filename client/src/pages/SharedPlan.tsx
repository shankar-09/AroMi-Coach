import { useRoute } from "wouter";
import { useSharedPlan } from "@/hooks/use-plans";
import { PlanDisplay } from "@/components/PlanDisplay";
import { Activity, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Footer } from "@/components/Footer";

export function SharedPlan() {
  const [, params] = useRoute("/plan/:shareId");
  const shareId = params?.shareId || "";
  const { data: plan, isLoading, error } = useSharedPlan(shareId);

  return (
    <div className="min-h-screen flex flex-col relative">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      
      <nav className="fixed top-0 w-full z-50 glass border-b-0 border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link href="/" className="flex items-center gap-2 group cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white shadow-lg">
                <Activity className="w-6 h-6" />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-foreground">
                AroMi <span className="text-primary">AI</span>
              </span>
            </Link>
            <Link href="/login" className="px-6 py-2 rounded-full bg-foreground text-background font-semibold hover:bg-primary transition-colors">
              Create Your Own
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1 pt-32 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {isLoading ? (
            <div className="h-[60vh] flex flex-col items-center justify-center text-muted-foreground gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p>Loading shared wellness plan...</p>
            </div>
          ) : error || !plan ? (
            <div className="h-[60vh] flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-4">
                <Activity className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Plan not found</h2>
              <p className="text-muted-foreground mb-6">This link might be invalid or expired.</p>
              <Link href="/" className="text-primary hover:underline font-medium">Return Home</Link>
            </div>
          ) : (
            <div className="glass-card p-6 md:p-10 border border-white/50">
              <PlanDisplay plan={plan} showActions={false} />
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
