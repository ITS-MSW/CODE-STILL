"use client";

import { DocEditor } from "@/components/screens/doc-editor";
import { docEditor } from "@/demo/screens/doc-editor";

export default function DocEditorPreview() {
  return <DocEditor {...docEditor} className="h-svh w-full rounded-none border-0" />;
}
