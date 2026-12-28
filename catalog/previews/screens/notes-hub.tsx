"use client";

import { NotesHub } from "@/components/screens/notes-hub";
import { notesHub } from "@/demo/screens/notes-hub";

export default function NotesHubPreview() {
  return <NotesHub {...notesHub} className="h-svh w-full rounded-none border-0" />;
}
