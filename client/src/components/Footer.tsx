import { Activity, Heart, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-white/40 border-t border-white/20 mt-20 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white">
                <Activity className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight text-foreground">
                AroMi <span className="text-primary">AI</span>
              </span>
            </div>
            <p className="mt-4 text-muted-foreground max-w-xs">
              Your Adaptive Health & Wellness Coach. Powered by AI to deliver personalized insights and tracking.
            </p>
          </div>
          
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Features</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li>Personalized Wellness Plans</li>
              <li>AI Health Coach Chat</li>
              <li>Stress & Mood Support</li>
              <li>Daily Habit Tracking</li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">About</h4>
            <p className="text-muted-foreground flex items-center gap-2 mb-2">
              <Heart className="w-4 h-4 text-destructive" /> Built for healthy you
            </p>
            <p className="text-muted-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-secondary" /> and healthy for your loved one's
            </p>
          </div>
        </div>
        
        <div className="mt-12 pt-8 border-t border-black/5 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} AroMi AI. Created by{" "}
            <span className="font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent px-0.5">
              Shankar Janamoni
            </span>
            . All rights reserved.
          </p>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span className="hover:text-foreground cursor-pointer transition-colors">Privacy</span>
            <span className="hover:text-foreground cursor-pointer transition-colors">Terms</span>
            <span className="hover:text-foreground cursor-pointer transition-colors">Contact</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
