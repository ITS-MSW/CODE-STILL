"use client";

import { ShortcutSheet } from "@/components/blocks/shortcut-sheet";

export default function ShortcutSheetPreview() {
  return (
    <ShortcutSheet
      groups={[
        { items: [{ keys: ["⌘", "K"], label: "Search everything" }, { keys: ["G", "I"], label: "Go to inbox" }, { keys: ["G", "B"], label: "Go to bookings" }, { keys: ["⌘", "B"], label: "Fold the sidebar" }], name: "Getting around" },
        { items: [{ keys: ["J"], label: "Next item" }, { keys: ["K"], label: "Previous item" }, { keys: ["E"], label: "Mark done" }, { keys: ["S"], label: "Snooze" }, { keys: ["R"], label: "Reply" }], name: "Inbox" },
        { items: [{ keys: ["C"], label: "New issue" }, { keys: ["1–4"], label: "Set priority" }, { keys: ["S"], label: "Next status" }], name: "Issues" },
        { items: [{ keys: ["D"], label: "Light or dark" }, { keys: ["⌘", "S"], label: "Save" }, { keys: ["?"], label: "This sheet" }], name: "Anywhere" },
      ]}
    />
  );
}
