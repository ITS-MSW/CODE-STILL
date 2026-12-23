import { PreviewAppearance, PreviewAppearanceScript } from "@/catalog/site/preview-appearance";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

/** Bare layout for previews rendered inside the catalog's iframe. */
export default function PreviewLayout({ children }: LayoutProps<"/preview">) {
  return (
    <>
      <PreviewAppearanceScript />
      <PreviewAppearance />
      <ToastProvider>
      <TooltipProvider>
        <div className="isolate relative flex min-h-svh flex-col bg-background">{children}</div>
      </TooltipProvider>
      </ToastProvider>
    </>
  );
}
