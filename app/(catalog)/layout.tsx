import { SiteHeader } from "@/catalog/site/site-header";
import { Toaster } from "@/components/base/toast";
import { ThemeProvider } from "@/components/providers/theme-provider";

export default function CatalogLayout({ children }: LayoutProps<"/">) {
  return (
    <ThemeProvider>
      <div className="relative isolate flex min-h-svh flex-col bg-background">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t">
          <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-2 px-4 py-6 text-muted-foreground text-xs sm:px-6">
            <span>CODE-STILL · a calm design system for back-office apps</span>
            <span>Built on UI SDK, bklit, Motion and Keyline Icons</span>
          </div>
        </footer>
      </div>
      <Toaster />
    </ThemeProvider>
  );
}
