import { SiteHeader } from "@/catalog/site/site-header";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/base/toast";
import { TooltipProvider } from "@/components/base/tooltip";

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
      <TooltipProvider>
        <div className="isolate relative flex min-h-svh flex-col bg-background">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <footer className="border-t">
            <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-2 px-4 py-6 text-muted-foreground text-xs sm:px-6">
              <span>CODE-STILL · design system for back-office apps</span>
              <span>Built on coss ui, Base UI, bklit and Motion</span>
            </div>
          </footer>
        </div>
      </TooltipProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
