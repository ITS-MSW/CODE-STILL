"use client";

import { Whiteboard } from "@/components/screens/whiteboard";
import { whiteboard } from "@/demo/screens/whiteboard";

export default function WhiteboardPreview() {
  return <Whiteboard {...whiteboard} className="h-svh w-full rounded-none border-0" />;
}
