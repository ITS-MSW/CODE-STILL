"use client";

import { MediaLibrary } from "@/components/screens/media-library";
import { mediaLibrary } from "@/demo/screens/media-library";

export default function MediaLibraryPreview() {
  return <MediaLibrary {...mediaLibrary} className="h-svh w-full rounded-none border-0" />;
}
