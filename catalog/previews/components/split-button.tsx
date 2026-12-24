"use client";

import { SplitButton } from "@/components/base/split-button";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function SplitButtonPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">November invoices · 48 ready</p>
        <p className="text-muted-foreground text-xs">€61,240 across three locations</p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <span className="text-muted-foreground text-xs">Members get them by email</span>
        <SplitButton
          actions={[
            { label: "Send all 48", run: () => wait(1800), running: "Sending invoices" },
            { description: "Hold them until you send", label: "Schedule for Dec 1", run: () => wait(900), running: "Scheduling" },
            { description: "Only to your own inbox", label: "Send a test to me", run: () => wait(700), running: "Sending test" },
            { description: "One file with every invoice", label: "Download as PDF", run: () => wait(1200), running: "Preparing PDF" },
          ]}
        />
      </div>
    </div>
  );
}
