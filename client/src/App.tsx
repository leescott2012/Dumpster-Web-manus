import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import ErrorToaster from "./components/ErrorToaster";
import { ThemeProvider } from "./contexts/ThemeContext";
import { installGlobalBugHandlers } from "./lib/bugLogger";

/**
 * Every route is code-split: a visitor only downloads the page they land on.
 * "/" picks Home or LandingPage at runtime (see RootGate) so shipping both in
 * the entry chunk meant every new visitor paid for the whole app, and every
 * signed-in user paid for the landing page's WebGL shader.
 *   Admin  → recharts + d3 + the genius HUD's regl reactor (~330 kB)
 *   LandingPage → @paper-design/shaders + regl (~150 kB)
 * Fallback is null on purpose — body background is already #0a0a0a, so a
 * chunk fetch shows the app's own backdrop instead of a spinner flash.
 */
const Home = lazy(() => import("./pages/Home"));
const Download = lazy(() => import("./pages/Download"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Admin = lazy(() => import("./pages/Admin"));

/**
 * "/" is the marketing page. The old web app is unlisted at /app. Auth
 * callbacks (magic-link tokens/errors in the hash) still land on "/", so they
 * render the app so Supabase can process them.
 */
function RootGate() {
  const hash = window.location.hash;
  const isAuthCallback =
    hash.includes("access_token") || hash.includes("token_hash") ||
    hash.includes("error") || hash.includes("type=");
  return isAuthCallback ? <Home /> : <Download />;
}

function Router() {
  return (
    <Switch>
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/admin" component={Admin} />
      <Route path="/app" component={Home} />
      <Route path="/" component={RootGate} />
      <Route component={Home} />
    </Switch>
  );
}

function App() {
  // Capture uncaught window errors + unhandled promise rejections → bug log.
  useEffect(() => { installGlobalBugHandlers(); }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                background: "#151515",
                border: "1px solid #1e1e1e",
                color: "#e8e8e8",
                fontSize: "13px",
              },
            }}
          />
          <Suspense fallback={null}>
            <Router />
          </Suspense>
          {/* Visible red error notifier with "Send to bug log" button.
              Mounted once at the top so it's available on every route. */}
          <ErrorToaster />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
