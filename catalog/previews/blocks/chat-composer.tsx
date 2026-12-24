"use client";

import * as React from "react";
import { ChatComposer } from "@/components/blocks/chat-composer";

const TEAM = ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"];

export default function ChatComposerPreview() {
  const [sent, setSent] = React.useState<string[]>([]);
  return (
    <div className="flex w-full max-w-md flex-col gap-2 rounded-xl border bg-card pt-3">
      <ul className="flex min-h-16 flex-col gap-1 px-4 text-sm">
        {sent.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
      <ChatComposer label="Message #riverside" onSend={(t) => setSent((s) => [...s, t])} people={TEAM} />
    </div>
  );
}
