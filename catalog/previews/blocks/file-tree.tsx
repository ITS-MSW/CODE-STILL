"use client";

import { FileTree } from "@/components/blocks/file-tree";
import { portalTree } from "@/demo/developer";

export default function FileTreePreview() {
  return <FileTree className="w-full max-w-xs" defaultOpen={["app", "app/book"]} nodes={portalTree} />;
}
