"use client";

import { SidebarEditor } from "@/components/blocks/sidebar-editor";
import { sidebarEditor } from "@/demo/sidebar-editor";

export default function SidebarEditorPreview() {
  return <SidebarEditor className="w-full max-w-3xl" {...sidebarEditor} />;
}
