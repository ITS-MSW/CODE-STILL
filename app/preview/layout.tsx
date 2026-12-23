import { PreviewAppearance, PreviewAppearanceScript } from "@/catalog/site/preview-appearance";
import { Toaster } from "@/components/base/toast";

/** Bare layout for previews rendered inside the catalog's iframe. */
export default function PreviewLayout({ children }: LayoutProps<"/preview">) {
  return (
    <>
      <PreviewAppearanceScript />
      <PreviewAppearance />
      <div className="relative isolate flex min-h-svh flex-col bg-stage bg-dots">{children}</div>
      <Toaster />
    </>
  );
}
