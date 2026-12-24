import type * as React from "react";
import { toItems } from "@/catalog/concepts/items";
import { DocsShell } from "@/catalog/concepts/docs/shell";

export default function DocsSketchLayout({ children }: { children: React.ReactNode }) {
  return <DocsShell items={toItems()}>{children}</DocsShell>;
}
