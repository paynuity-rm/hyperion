import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import NotFound from "@/pages/not-found";
import { AppShell } from "@/components/app-shell";
import { GlobalFiltersProvider } from "@/components/global-filters";
import { PortalGate } from "@/components/portal-gate";

import Login from "@/pages/login";
import ExecutiveOverview from "@/pages/executive-overview";
import SettingsPage from "@/pages/settings";
import UsersPage from "@/pages/users";
import RolesPage from "@/pages/roles";
import BanksPage from "@/pages/banks";
import AssociationsPage from "@/pages/associations";
import MerchantsPage from "@/pages/merchants";
import MerchantDetailPage from "@/pages/merchant-detail";
import ReportsIndex from "@/pages/reports";
import ReportDetail from "@/pages/report-detail";
import PlaceholderPage from "@/pages/placeholder";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="*">
        <AppShell>
          <Switch>
            <Route path="/" component={ExecutiveOverview} />
            <Route path="/merchants" component={MerchantsPage} />
            <Route path="/merchants/:merchantKey" component={MerchantDetailPage} />
            <Route path="/settings" component={SettingsPage} />
            <Route path="/users" component={UsersPage} />
            <Route path="/roles" component={RolesPage} />
            <Route path="/banks" component={BanksPage} />
            <Route path="/associations" component={AssociationsPage} />
            <Route path="/reports" component={ReportsIndex} />
            <Route path="/reports/:reportId" component={ReportDetail} />
            <Route path="/fee-analysis" component={() => <PlaceholderPage title="Fee Analysis" />} />
            <Route path="/trends" component={() => <PlaceholderPage title="Trends" />} />
            <Route path="/geography" component={() => <PlaceholderPage title="Geography" />} />
            <Route path="/data-quality" component={() => <PlaceholderPage title="Data Quality" />} />
            <Route component={NotFound} />
          </Switch>
        </AppShell>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <PortalGate>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <GlobalFiltersProvider>
                <Router />
              </GlobalFiltersProvider>
            </WouterRouter>
            <Toaster />
          </PortalGate>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
