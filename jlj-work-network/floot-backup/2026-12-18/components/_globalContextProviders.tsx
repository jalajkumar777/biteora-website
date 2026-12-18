import { ReactNode, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeModeProvider } from "../helpers/themeMode";
import { TooltipProvider } from "./Tooltip";
import { Toaster } from "./Toaster";
import { ScrollToHashElement } from "./ScrollToHashElement";
import { AuthProvider } from "../helpers/useAuth";
import { useAuth } from "../helpers/useAuth";
import { FlootRealtimeProvider, useRealtimeClient } from "./FlootRealtimeProvider";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute “fresh” window
    },
  },
});

function RealtimeAuthBridge() {
  const { authState } = useAuth();
  const client = useRealtimeClient();
  useEffect(() => {
    if (authState.type === "authenticated") client.connect();
  }, [authState.type, client]);
  return null;
}

function PwaMetadata() {
  return <><link rel="manifest" href="/manifest.json" /><meta name="theme-color" content="#176b48" /><meta name="apple-mobile-web-app-capable" content="yes" /><meta name="apple-mobile-web-app-title" content="JLJ" /></>;
}

export const GlobalContextProviders = ({
  children,
}: {
  children: ReactNode;
}) => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeModeProvider>
        <FlootRealtimeProvider>
          <AuthProvider>
            <RealtimeAuthBridge />
            <PwaMetadata />
            <ScrollToHashElement />
            <TooltipProvider>
              {children}
              {/* Renders every toast(...) from helpers/toast. Mounted once, here. */}
              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </FlootRealtimeProvider>
      </ThemeModeProvider>
    </QueryClientProvider>
  );
};
   56
