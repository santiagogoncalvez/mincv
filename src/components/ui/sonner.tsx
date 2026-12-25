"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      duration={3200}
      closeButton={true}
      toastOptions={{
        classNames: {
          error: "text-destructive",
        },
      }}
    />
  );
}
