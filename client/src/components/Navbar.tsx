import { Link, useLocation } from "wouter";
import { Activity, Menu, X, LogOut, User as UserIcon, LayoutDashboard, Camera, Heart, ScanBarcode, Moon, Sun, Crown } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function Navbar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <nav className="fixed top-0 w-full z-50 glass border-b-0 border-white/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <Link href="/" className="flex items-center gap-2 group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
              <Activity className="w-6 h-6" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight text-foreground">
              AroMi <span className="text-primary">AI</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link href="/" className={`font-medium transition-colors ${location === '/' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>Home</Link>
            <Link href="/pricing" className={`flex items-center gap-1.5 font-medium transition-colors ${location === '/pricing' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
              <Crown className="w-4 h-4" />Pricing
            </Link>
            {user && (
              <>
                <Link href="/dashboard" className={`flex items-center gap-1.5 font-medium transition-colors ${location === '/dashboard' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                  <LayoutDashboard className="w-4 h-4" />Dashboard
                </Link>
                <Link href="/food-scanner" className={`flex items-center gap-1.5 font-medium transition-colors ${location === '/food-scanner' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                  <Camera className="w-4 h-4" />Food Scanner
                </Link>
                <Link href="/blood-pressure" className={`flex items-center gap-1.5 font-medium transition-colors ${location === '/blood-pressure' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                  <Heart className="w-4 h-4" />BP Checker
                </Link>
                <Link href="/barcode-scanner" className={`flex items-center gap-1.5 font-medium transition-colors ${location === '/barcode-scanner' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                  <ScanBarcode className="w-4 h-4" />Barcode
                </Link>
              </>
            )}

            <div className="flex items-center gap-3 ml-4">
              <button
                data-testid="button-theme-toggle"
                onClick={toggleTheme}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-white/60 dark:bg-white/10 border border-white/40 dark:border-white/20 hover:bg-white/90 dark:hover:bg-white/20 transition-all shadow-sm"
                aria-label="Toggle dark mode"
              >
                {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              </button>

              {user ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground bg-white/50 dark:bg-white/10 px-3 py-1.5 rounded-full border border-white/60 dark:border-white/20">
                    <UserIcon className="w-4 h-4" />
                    {user.email.split('@')[0]}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => logout()} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </Button>
                </div>
              ) : (
                <Link href="/login" className="px-6 py-2.5 rounded-full bg-foreground text-background font-semibold hover:bg-primary hover:text-primary-foreground hover:shadow-lg hover:shadow-primary/20 transition-all duration-300">
                  Get Started
                </Link>
              )}
            </div>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white/60 dark:bg-white/10 border border-white/40 dark:border-white/20"
              aria-label="Toggle dark mode"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
            <button onClick={toggleMenu} className="text-foreground hover:text-primary transition-colors p-2">
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden absolute top-20 left-0 w-full glass bg-white/90 dark:bg-slate-900/90 border-b border-white/20 shadow-xl py-4 px-4 flex flex-col gap-4"
          >
            <Link href="/" onClick={toggleMenu} className="font-medium p-2 text-lg">Home</Link>
            <Link href="/pricing" onClick={toggleMenu} className="font-medium p-2 text-lg flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />Pricing
            </Link>
            {user && (
              <>
                <Link href="/dashboard" onClick={toggleMenu} className="font-medium p-2 text-lg flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-primary" />Dashboard
                </Link>
                <Link href="/food-scanner" onClick={toggleMenu} className="font-medium p-2 text-lg flex items-center gap-2">
                  <Camera className="w-5 h-5 text-green-500" />Food Scanner
                </Link>
                <Link href="/blood-pressure" onClick={toggleMenu} className="font-medium p-2 text-lg flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500" />BP Checker
                </Link>
                <Link href="/barcode-scanner" onClick={toggleMenu} className="font-medium p-2 text-lg flex items-center gap-2">
                  <ScanBarcode className="w-5 h-5 text-amber-500" />Barcode Scanner
                </Link>
              </>
            )}
            <hr className="border-border/50" />
            {user ? (
              <Button variant="ghost" onClick={() => { logout(); toggleMenu(); }} className="justify-start text-destructive text-lg">
                <LogOut className="w-5 h-5 mr-3" />
                Logout
              </Button>
            ) : (
              <Link href="/login" onClick={toggleMenu} className="w-full block text-center py-3 rounded-xl bg-foreground text-background font-semibold text-lg">
                Get Started
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
