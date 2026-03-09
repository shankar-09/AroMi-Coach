import { Link } from "wouter";
import { ArrowRight, Brain, Activity, HeartPulse, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { motion } from "framer-motion";

export function Landing() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Decorative background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-10%] w-[30%] h-[50%] bg-secondary/20 rounded-full blur-[120px] pointer-events-none" />
      
      <Navbar />

      <main className="flex-1 pt-32 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Hero Section */}
          <div className="text-center max-w-3xl mx-auto mt-10 md:mt-20">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-primary/20 text-primary font-medium text-sm mb-6"
            >
              <Sparkles className="w-4 h-4" />
              Your Personal AI Health Coach
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-5xl md:text-7xl font-display font-bold leading-tight mb-6"
            >
              Adaptive Health & Wellness <span className="text-gradient">Simplified.</span>
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto"
            >
              AroMi AI analyzes your lifestyle to create personalized routines, track your habits, and provide intelligent support for your mind and body.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link href="/register" className="px-8 py-4 rounded-full bg-primary text-primary-foreground font-semibold text-lg shadow-xl shadow-primary/25 hover-elevate flex items-center gap-2">
                Start Your Wellness Plan <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/login" className="px-8 py-4 rounded-full glass font-semibold text-lg hover-elevate">
                Login to Dashboard
              </Link>
            </motion.div>
          </div>

          {/* Features Grid */}
          <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass-card p-8 text-center md:text-left"
            >
              <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto md:mx-0 mb-6 shadow-inner">
                <Brain className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-display font-bold mb-3">AI-Powered Plans</h3>
              <p className="text-muted-foreground">Receive custom daily routines tailored to your age, weight, and stress levels.</p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="glass-card p-8 text-center md:text-left relative overflow-hidden"
            >
              <div className="w-14 h-14 bg-green-100 text-primary rounded-2xl flex items-center justify-center mx-auto md:mx-0 mb-6 shadow-inner">
                <Activity className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-display font-bold mb-3">Habit Tracking</h3>
              <p className="text-muted-foreground">Log your water intake, sleep, and exercise with beautiful, intuitive progress bars.</p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="glass-card p-8 text-center md:text-left"
            >
              <div className="w-14 h-14 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center mx-auto md:mx-0 mb-6 shadow-inner">
                <HeartPulse className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-display font-bold mb-3">24/7 Health Coach</h3>
              <p className="text-muted-foreground">Chat with AroMi AI anytime. Feeling stressed? Just ask for immediate breathing exercises.</p>
            </motion.div>
          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
