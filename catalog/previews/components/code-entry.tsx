"use client";

import { CodeEntry } from "@/components/base/code-entry";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function CodeEntryPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-xl border bg-card px-4 py-6 text-center">
      <div className="flex flex-col gap-1">
        <p className="font-medium text-sm">Check your phone</p>
        <p className="text-muted-foreground text-xs">We texted a code to +33 6 •• •• 41 28 to open Atlas House’s door.</p>
      </div>
      <CodeEntry
        onResend={() => undefined}
        onVerify={async (code) => {
          await wait(700);
          return code === "240611";
        }}
      />
      <p className="text-muted-foreground text-xs">
        Try <span className="font-mono text-foreground">240611</span>, or paste it.
      </p>
    </div>
  );
}
