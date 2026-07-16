import { useLocation, Link } from "wouter";
import {
  ArrowRight, Brain, Activity, HeartPulse, Sparkles,
  Camera, ScanBarcode, Heart, MessageCircle, Star, Lock,
  ChevronRight, Zap, Shield, TrendingUp,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";

const features = [
  {
    icon: Camera,
    color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400",
    badge: "Popular",
    badgeColor: "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400",
    title: "Food Scanner",
    description: "Snap a photo of any meal and instantly get calories, macros, vitamins, and a healthier alternative suggestion powered by AI.",
    href: "/food-scanner",
    tags: ["Calories", "Macros", "AI Tips"],
  },
  {
    icon: ScanBarcode,
    color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    badge: "New",
    badgeColor: "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400",
    title: "Barcode Scanner",
    description: "Scan product barcodes to get full nutrition facts, health verdict (yes/moderate/no), and personalised recommendations.",
    href: "/barcode-scanner",
    tags: ["Product Info", "Health Score", "Nutrition"],
  },
  {
    icon: Heart,
    color: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
    badge: null,
    badgeColor: "",
    title: "Blood Pressure Checker",
    description: "Enter your systolic, diastolic, and heart rate readings to get an instant AI health assessment with risk factors and tips.",
    href: "/blood-pressure",
    tags: ["Risk Analysis", "AI Advice", "Heart Health"],
  },
  {
    icon: Brain,
    color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
    badge: "Core",
    badgeColor: "bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400",
    title: "AI Wellness Plan",
    description: "Get a personalised 7-day wellness plan based on your age, weight, sleep, exercise level, and stress. Animated, shareable & downloadable.",
    href: "/dashboard",
    tags: ["7-Day Plan", "Shareable", "PDF Export"],
  },
  {
    icon: Activity,
    color: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    badge: null,
    badgeColor: "",
    title: "Habit Tracker",
    description: "Track daily water intake, sleep hours, and exercise with visual progress bars. Build streaks and earn badges to stay motivated.",
    href: "/dashboard",
    tags: ["Streaks", "Badges", "Progress"],
  },
  {
    icon: MessageCircle,
    color: "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400",
    badge: null,
    badgeColor: "",
    title: "AI Health Coach",
    description: "Chat with AroMi AI 24/7. Get instant answers about stress, sleep, nutrition, or workouts with voice-enabled responses.",
    href: "/dashboard",
    tags: ["24/7 Chat", "Voice", "Instant Tips"],
  },
];

const stats = [
  { value: "6+", label: "Health Features" },
  { value: "AI", label: "Powered Analysis" },
  { value: "100%", label: "Personalised" },
  { value: "Free", label: "To Get Started" },
];

function FeatureCard({ feature, index, onNavigate }: { feature: typeof features[0], index: number, onNavigate: (href: string) => void }) {
  const Icon = feature.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.08 }}
      onClick={() => onNavigate(feature.href)}
      data-testid={`feature-card-${index}`}
      className="glass-card p-6 cursor-pointer group hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1 transition-all duration-300 border border-white/40 dark:border-white/10 flex flex-col"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 ${feature.color} rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0`}>
          <Icon className="w-6 h-6" />
        </div>
        {feature.badge && (
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${feature.badgeColor}`}>
            {feature.badge}
          </span>
        )}
      </div>

      <h3 className="text-lg font-display font-bold mb-2 group-hover:text-primary transition-colors">{feature.title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed flex-1">{feature.description}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {feature.tags.map(tag => (
          <span key={tag} className="text-xs px-2 py-0.5 bg-muted rounded-full text-muted-foreground">{tag}</span>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-1 text-primary text-sm font-semibold opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-200">
        Try it now <ChevronRight className="w-4 h-4" />
      </div>
    </motion.div>
  );
}

export function Landing() {
  const [, setLocation] = useLocation();
  const { user, isLoading } = useAuth();

  const handleFeatureClick = (href: string) => {
    if (isLoading) return;
    if (user) {
      setLocation(href);
    } else {
      setLocation("/register");
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-10%] w-[30%] h-[50%] bg-secondary/20 rounded-full blur-[120px] pointer-events-none" />

      <Navbar />

      <main className="flex-1 pt-32 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* ── Hero ── */}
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
              Adaptive Health &amp; Wellness <span className="text-gradient">Simplified.</span>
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
              {user ? (
                <Link href="/dashboard" className="px-8 py-4 rounded-full bg-primary text-primary-foreground font-semibold text-lg shadow-xl shadow-primary/25 hover-elevate flex items-center gap-2" data-testid="cta-go-dashboard">
                  Go to Dashboard <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link href="/register" className="px-8 py-4 rounded-full bg-primary text-primary-foreground font-semibold text-lg shadow-xl shadow-primary/25 hover-elevate flex items-center gap-2" data-testid="cta-get-started">
                    Start Your Wellness Plan <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link href="/login" className="px-8 py-4 rounded-full glass font-semibold text-lg hover-elevate" data-testid="cta-login">
                    Login to Dashboard
                  </Link>
                </>
              )}
            </motion.div>
          </div>

          {/* ── Stats ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {stats.map((s, i) => (
              <div key={i} className="glass-card p-6 text-center border border-white/30 dark:border-white/10">
                <div className="text-3xl font-display font-bold text-primary mb-1">{s.value}</div>
                <div className="text-sm text-muted-foreground font-medium">{s.label}</div>
              </div>
            ))}
          </motion.div>

          {/* ── Features Section ── */}
          <div className="mt-24">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm mb-4">
                <Zap className="w-4 h-4" />
                Everything you need
              </div>
              <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
                Powerful Health <span className="text-gradient">Features</span>
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Click any feature below to try it.{" "}
                {!user && !isLoading && (
                  <span>
                    <Link href="/register" className="text-primary font-semibold hover:underline">Sign up free</Link> to unlock full access.
                  </span>
                )}
              </p>

              {/* Auth gate notice for guests */}
              {!user && !isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 text-amber-700 dark:text-amber-400 text-sm font-medium"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Features require a free account — clicking any card will take you to sign up
                </motion.div>
              )}
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, i) => (
                <FeatureCard key={feature.title} feature={feature} index={i} onNavigate={handleFeatureClick} />
              ))}
            </div>
          </div>

          {/* ── Why AroMi ── */}
          <div className="mt-24">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-4xl font-display font-bold mb-4">Why choose <span className="text-gradient">AroMi AI?</span></h2>
              <p className="text-muted-foreground text-lg max-w-xl mx-auto">Built for real people who want smarter health decisions without the overwhelm.</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: Zap, color: "text-yellow-500", bg: "bg-yellow-100 dark:bg-yellow-900/30", title: "Instant AI Insights", desc: "Get nutrition breakdowns, health risk assessments, and wellness plans in seconds — no waiting, no guesswork." },
                { icon: Shield, color: "text-primary", bg: "bg-primary/10", title: "Private & Secure", desc: "Your health data stays yours. Secure sessions, no third-party sharing, and no invasive tracking." },
                { icon: TrendingUp, color: "text-green-500", bg: "bg-green-100 dark:bg-green-900/30", title: "Progress You Can See", desc: "Track streaks, earn badges, and watch your AroMi Wellness Score climb as you build healthier habits." },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="glass-card p-8 text-center border border-white/40 dark:border-white/10"
                  >
                    <div className={`w-14 h-14 ${item.bg} ${item.color} rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-inner`}>
                      <Icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-display font-bold mb-3">{item.title}</h3>
                    <p className="text-muted-foreground">{item.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* ── CTA Banner ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-24 glass-card p-10 md:p-14 text-center border border-primary/20 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none" />
            <div className="relative">
              <div className="flex justify-center mb-4">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-5 h-5 text-yellow-400 fill-yellow-400" />)}
              </div>
              <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
                Ready to transform <span className="text-gradient">your health?</span>
              </h2>
              <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
                Join AroMi AI today and start your personalised wellness journey. It&apos;s free to get started.
              </p>
              {user ? (
                <Link href="/dashboard" className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-primary text-primary-foreground font-semibold text-lg shadow-xl shadow-primary/25 hover-elevate" data-testid="cta-banner-dashboard">
                  Open Dashboard <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <Link href="/register" className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-primary text-primary-foreground font-semibold text-lg shadow-xl shadow-primary/25 hover-elevate" data-testid="cta-banner-signup">
                  Create Free Account <ArrowRight className="w-5 h-5" />
                </Link>
              )}
            </div>
          </motion.div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
