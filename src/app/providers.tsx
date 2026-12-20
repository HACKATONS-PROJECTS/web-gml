"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { ApiError } from "@/lib/api/client";
import { LanguageProvider } from "@/lib/i18n";

export default function Providers({ children }: { children: React.ReactNode }) {
  // useState : un seul QueryClient par visiteur, conservé entre les rendus.
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000, // les données restent « fraîches » 30 s : pas de requête en double en naviguant
            refetchOnWindowFocus: false,
            // On ne relance pas une erreur 4xx (droits, validation) ; on retente 2 fois les coupures réseau et les 5xx.
            retry: (count, error) => !(error instanceof ApiError && error.status && error.status < 500) && count < 2,
          },
        },
      }),
  );
  return (
    <LanguageProvider>
      <QueryClientProvider client={client}>
        <MotionConfig reducedMotion="user">
          {children}
        </MotionConfig>
      </QueryClientProvider>
    </LanguageProvider>
  );
}
