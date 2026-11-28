"use client";
import { ClerkProvider } from "@clerk/nextjs";

export function AppClerkProvider({ children }) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#059669",
        },
        layout: {
          logoImageUrl: "/assets/icons/hrbook-logo.png?v=3",
          logoPlacement: "inside",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
