import type * as React from "react";
import { Toaster } from "@/components/base/toast";
import { ThemeProvider } from "@/components/providers/theme-provider";

/**
 * Sketches of three directions for the library's docs. Each brings its own
 * navigation, so there is no site header here.
 */
export default function ConceptsLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <div className="relative isolate min-h-svh bg-background">{children}</div>
      <Toaster />
    </ThemeProvider>
  );
}
