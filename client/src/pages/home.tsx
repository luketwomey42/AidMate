import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Stethoscope, 
  FileText, 
  Camera, 
  Ambulance,
  Sun,
  Moon,
  LogIn,
  LogOut,
  CreditCard,
  Check,
  Loader2,
  Settings,
} from "lucide-react";
import { MedicalAdvice } from "@/components/medical-advice";
import { NarrativeAssistant } from "@/components/narrative-assistant";
import { DocumentScanner } from "@/components/document-scanner";
import { useTheme } from "@/lib/theme-provider";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface SubscriptionStatus {
  status: "active" | "inactive" | "past_due" | "canceled";
  plan?: string;
  agencyName?: string;
}

interface StripeProduct {
  id: string;
  name: string;
  description: string;
  prices: Array<{
    id: string;
    unit_amount: number;
    currency: string;
    recurring?: { interval: string };
  }>;
}

export default function Home() {
  const [activeTool, setActiveTool] = useState<"medical" | "narrative" | "scanner">("medical");
  const { theme, setTheme } = useTheme();
  const { user, isLoading: authLoading, isAuthenticated, logout } = useAuth();
  const { toast } = useToast();
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  const { data: subscription, isLoading: subLoading } = useQuery<SubscriptionStatus>({
    queryKey: ["/api/subscription/status"],
    enabled: isAuthenticated,
  });

  const { data: productsData } = useQuery<{ data: StripeProduct[] }>({
    queryKey: ["/api/stripe/products"],
    enabled: isAuthenticated && subscription?.status !== "active",
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "success") {
      toast({
        title: "Subscription activated",
        description: "Welcome to EMS AI Assistant Pro!",
      });
      window.history.replaceState({}, "", "/");
    } else if (params.get("checkout") === "cancel") {
      toast({
        title: "Checkout cancelled",
        description: "You can subscribe anytime to access AI tools.",
        variant: "destructive",
      });
      window.history.replaceState({}, "", "/");
    }
  }, [toast]);

  const handleCheckout = async (priceId: string) => {
    setCheckoutLoading(priceId);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ priceId }),
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Failed to create checkout session");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      setCheckoutLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      const response = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to open subscription management",
        variant: "destructive",
      });
    }
  };

  const tools = [
    { id: "medical" as const, label: "Protocol Reference", icon: Stethoscope, description: "Look up EMS protocols" },
    { id: "narrative" as const, label: "Narrative Assistant", icon: FileText, description: "Help writing PCR narratives" },
    { id: "scanner" as const, label: "Document Scanner", icon: Camera, description: "Extract info from photos" },
  ];

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <header className="flex items-center justify-between gap-4 p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
              <Ambulance className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">EMS AI Assistant</h1>
              <p className="text-xs text-muted-foreground">Protocol reference and documentation tools</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              data-testid="button-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button asChild data-testid="button-login">
              <a href="/api/login">
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </a>
            </Button>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4">AI-Powered Tools for EMS Providers</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Protocol reference, narrative writing, and document scanning - designed as a companion tool for field use.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {tools.map((tool) => (
              <Card key={tool.id}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-3">
                    <tool.icon className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{tool.label}</CardTitle>
                  <CardDescription>{tool.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>

          <div className="text-center">
            <Button size="lg" asChild data-testid="button-get-started">
              <a href="/api/login">Get Started</a>
            </Button>
            <p className="text-sm text-muted-foreground mt-4">
              This is an advisory tool only. Does not replace provider decision-making or store patient data.
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (subLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (subscription?.status !== "active") {
    const products = productsData?.data || [];
    
    return (
      <div className="min-h-screen bg-background">
        <header className="flex items-center justify-between gap-4 p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
              <Ambulance className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">EMS AI Assistant</h1>
              <p className="text-xs text-muted-foreground">Protocol reference and documentation tools</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              data-testid="button-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" onClick={() => logout()} data-testid="button-logout">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Subscribe to Access AI Tools</h2>
            <p className="text-muted-foreground">
              Welcome, {user?.firstName || user?.email}! Choose a plan to unlock all features.
            </p>
          </div>

          {products.length === 0 ? (
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading pricing...</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {products.map((product) =>
                product.prices.map((price) => (
                  <Card key={price.id} className="relative">
                    <CardHeader>
                      <CardTitle>{product.name}</CardTitle>
                      <CardDescription>{product.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-4">
                        <span className="text-3xl font-bold">
                          ${(price.unit_amount / 100).toFixed(2)}
                        </span>
                        <span className="text-muted-foreground">
                          /{price.recurring?.interval || "one-time"}
                        </span>
                      </div>
                      
                      <ul className="space-y-2 mb-6">
                        <li className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-green-500" />
                          Protocol Reference Tool
                        </li>
                        <li className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-green-500" />
                          Narrative Writing Assistant
                        </li>
                        <li className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-green-500" />
                          Document Scanner
                        </li>
                        <li className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-green-500" />
                          Unlimited Users per Agency
                        </li>
                      </ul>

                      <Button 
                        className="w-full" 
                        onClick={() => handleCheckout(price.id)}
                        disabled={checkoutLoading !== null}
                        data-testid={`button-subscribe-${price.recurring?.interval || 'once'}`}
                      >
                        {checkoutLoading === price.id ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <CreditCard className="w-4 h-4 mr-2" />
                        )}
                        Subscribe
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full">
      <header className="flex items-center justify-between gap-4 p-4 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
            <Ambulance className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">EMS AI Assistant</h1>
            <p className="text-xs text-muted-foreground">
              {subscription?.agencyName || "Protocol reference and documentation tools"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">
            Active
          </Badge>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleManageSubscription}
            data-testid="button-manage-subscription"
          >
            <Settings className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            data-testid="button-theme-toggle"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" onClick={() => logout()} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-64 border-r border-border bg-muted/30 p-4 flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Tools</p>
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              className={`flex items-start gap-3 p-3 rounded-md text-left transition-colors ${
                activeTool === tool.id 
                  ? "bg-primary text-primary-foreground" 
                  : "hover-elevate"
              }`}
              data-testid={`button-tool-${tool.id}`}
            >
              <tool.icon className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">{tool.label}</p>
                <p className={`text-xs ${activeTool === tool.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {tool.description}
                </p>
              </div>
            </button>
          ))}
          
          <div className="mt-auto pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground">
              This is an advisory tool only. Does not replace provider decision-making or store patient data.
            </p>
          </div>
        </aside>

        <main className="flex-1 overflow-hidden">
          {activeTool === "medical" && <MedicalAdvice />}
          {activeTool === "narrative" && <NarrativeAssistant />}
          {activeTool === "scanner" && <DocumentScanner />}
        </main>
      </div>
    </div>
  );
}
