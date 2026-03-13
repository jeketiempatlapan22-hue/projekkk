import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";

import PlayerPage from "@/pages/player";
import AdminLogin from "@/pages/admin/login";
import AdminDashboard from "@/pages/admin/dashboard";
import ModLogin from "@/pages/mod/login";
import ModDashboard from "@/pages/mod/dashboard";

const originalFetch = window.fetch;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  const isApiCall = url.startsWith("/api/") || url.startsWith(`${basePath}/api/`);

  if (isApiCall) {
    let token = null;
    const path = window.location.pathname;
    const strippedPath = basePath ? path.replace(basePath, "") : path;

    if (strippedPath.startsWith("/panel")) {
      token = localStorage.getItem("adminToken");
    } else if (strippedPath.startsWith("/mod")) {
      token = localStorage.getItem("modToken");
    }

    if (token) {
      init = init || {};
      init.headers = {
        ...init.headers,
        Authorization: `Bearer ${token}`
      };
    }
  }

  return originalFetch(input, init);
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={PlayerPage} />
      <Route path="/panel/login" component={AdminLogin} />
      <Route path="/panel" component={AdminDashboard} />
      <Route path="/mod/login" component={ModLogin} />
      <Route path="/mod" component={ModDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
