import { useEffect } from "react";
import { useLocation, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ChatProvider } from "@/contexts/ChatContext";
import { ChatWidget } from "@/components/ChatWidget";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Auth } from "@/pages/Auth";
import Signup from "@/pages/Signup";
import { ResetPassword } from "@/pages/ResetPassword";
import SignupSuccess from "./pages/SignupSuccess";
import SSOCallback from "./pages/SSOCallback";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Assessment from "./pages/Assessment";
import Playbook from "./pages/Playbook";
import PlaybookAdmin from "./pages/PlaybookAdmin";
import Initiatives from "./pages/Initiatives";
import Organization from "./pages/Organization";
// import Team from "./pages/Team"; // TODO: Re-enable when Team functionality is ready
import Survey from "./pages/Survey";
import Metrics from "./pages/Metrics";
import MetricDetailPage from "./pages/MetricDetailPage";
// Suggestions and OverlapReview are now tabs within Metrics
import PublicSurvey from "./pages/PublicSurvey";
import Present from "./pages/Present";
import JiraCallback from "./pages/JiraCallback";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import { initPostHog, posthog } from "@/lib/posthog";
import { StytchAuthProvider } from "@/hooks/useStytchAuth";

const queryClient = new QueryClient();

// Initialize PostHog
initPostHog();

const getPageTitle = (pathname: string) => {
  switch (pathname) {
    case '/':
      return 'Welcome';
    case '/dashboard':
      return 'Strategy Dashboard';
    case '/assessment':
      return 'Strategy Assessment';
    case '/initiatives':
      return 'Strategic Initiatives';
    case '/playbook':
      return 'Analytics Playbook';
    case '/present':
      return 'Present';
    case '/survey':
      return 'Survey';
    case '/metrics':
      return 'Metrics Glossary';
    case '/metric-analyst/suggestions':
      return 'Suggestions Inbox';
    case '/metrics/governance/overlaps':
      return 'Overlap Review Queue';
    case '/settings':
      return 'Settings';
    case '/organization':
      return 'Organization Setup';
    // case '/team':
    //   return 'Team Management'; // TODO: Re-enable when Team functionality is ready
    case '/admin':
      return 'Administration';
    default:
      return 'Analytics Platform';
  }
};

const AppContent = () => {
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);
  const { user } = useAuth();

  // Track page views and identify users with PostHog
  useEffect(() => {
    posthog.capture('$pageview');
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      posthog.identify(user.id, {
        email: user.email,
      });
    } else {
      posthog.reset();
    }
  }, [user]);

  // If user is authenticated and on root, redirect to dashboard
  if (user && location.pathname === '/') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    /*
      NOTE: Do not make the global app shell a flex row.
      Auth/marketing routes (e.g. /signup) need to be able to render full-bleed layouts.
      Protected app routes already wrap themselves in their own flex layouts.
    */
    <div className="min-h-screen w-full bg-background">
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/signup-success" element={<SignupSuccess />} />
        <Route path="/sso/callback" element={<SSOCallback />} />
        <Route path="/" element={
          !user ? <Index /> : <Navigate to="/dashboard" replace />
        } />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Dashboard />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/assessment" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Assessment />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/playbook" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Playbook />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/admin" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <PlaybookAdmin />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/initiatives" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Initiatives />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/organization" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Organization />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        {/* TODO: Re-enable when Team functionality is ready
        <Route path="/team" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Team />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        */}
        <Route path="/survey" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Survey />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/metrics" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <header className="h-16 flex items-center justify-between border-b px-6">
                    <div>
                      <h1 className="text-2xl font-bold text-foreground">{pageTitle}</h1>
                    </div>
                    <ThemeToggle />
                  </header>
                  <main className="flex-1 overflow-auto">
                    <Metrics />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/metrics/:id" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <main className="flex-1 overflow-auto">
                    <MetricDetailPage />
                  </main>
                </div>
              </div>
              <ChatWidget />
            </SidebarProvider>
          </ProtectedRoute>
        } />
        {/* Redirect old standalone routes to /metrics */}
        <Route path="/metric-analyst/suggestions" element={<Navigate to="/metrics" replace />} />
        <Route path="/metrics/governance/overlaps" element={<Navigate to="/metrics" replace />} />
        <Route path="/present" element={
          <ProtectedRoute>
            <SidebarProvider defaultOpen={false}>
              <div className="min-h-screen flex w-full">
                <AppSidebar />
                <div className="flex-1 flex flex-col">
                  <main className="flex-1 overflow-hidden">
                    <Present />
                  </main>
                </div>
              </div>
            </SidebarProvider>
          </ProtectedRoute>
        } />
        <Route path="/callback" element={<JiraCallback />} />
        <Route path="/settings" element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        } />
        <Route path="/s/:publicId" element={<PublicSurvey />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <TooltipProvider>
        <Toaster />
        <BrowserRouter>
          <AuthProvider>
            <StytchAuthProvider>
              <ChatProvider>
                <AppContent />
              </ChatProvider>
            </StytchAuthProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
