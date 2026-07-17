import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PaywallProvider } from "@/hooks/use-paywall";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

// Pages
import { Landing } from "./pages/Landing";
import { Auth } from "./pages/Auth";
import { Dashboard } from "./pages/Dashboard";
import { SharedPlan } from "./pages/SharedPlan";
import { FoodScanner } from "./pages/FoodScanner";
import { BloodPressure } from "./pages/BloodPressure";
import { BarcodeScanner } from "./pages/BarcodeScanner";
import { Pricing } from "./pages/Pricing";

function ProtectedRoute({ component: Component }: { component: any }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }
  
  if (!user) {
    return <Redirect to="/login" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login">
        <Auth isLogin={true} />
      </Route>
      <Route path="/register">
        <Auth isLogin={false} />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/food-scanner">
        <ProtectedRoute component={FoodScanner} />
      </Route>
      <Route path="/blood-pressure">
        <ProtectedRoute component={BloodPressure} />
      </Route>
      <Route path="/barcode-scanner">
        <ProtectedRoute component={BarcodeScanner} />
      </Route>
      <Route path="/pricing" component={Pricing} />
      <Route path="/plan/:shareId" component={SharedPlan} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <PaywallProvider>
          <Toaster />
          <Router />
        </PaywallProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
