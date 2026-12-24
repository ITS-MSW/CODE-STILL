"use client";

import { useEffect, useState } from "react";
import {
  ComposingIndicator,
  type Typer,
  TypingCrowd,
  TypingDots,
  TypingName,
} from "@/components/base/typing-indicators";

const team: Record<string, Typer> = {
  sam: { id: "sam", name: "Sam Okafor", initials: "SO", avatarClassName: "bg-status-blue text-status-blue dark:bg-status-blue dark:text-status-blue" },
  ana: { id: "ana", name: "Ana Ruiz", initials: "AR", avatarClassName: "bg-status-red text-status-red dark:bg-status-red dark:text-status-red" },
  leo: { id: "leo", name: "Leo Brandt", initials: "LB", avatarClassName: "bg-status-amber text-status-amber dark:bg-status-amber dark:text-status-amber" },
  kai: { id: "kai", name: "Kai Moreno", initials: "KM", avatarClassName: "bg-status-green text-status-green dark:bg-status-green dark:text-status-green" },
  ivy: { id: "ivy", name: "Ivy Chen", initials: "IC", avatarClassName: "bg-status-violet text-status-violet dark:bg-status-violet dark:text-status-violet" },
};

const script = [["sam", "ana"], ["sam", "ana", "leo"], ["sam", "ana", "leo", "kai", "ivy"], ["ana", "leo", "kai"], ["leo"], ["leo", "sam"]];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-16 items-center gap-4 px-4 py-3">
      <span className="w-16 shrink-0 text-muted-foreground text-xs">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export default function TypingIndicatorsDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % script.length), 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="w-full max-w-[400px] divide-y rounded-2xl border bg-card shadow-xs/5">
      <Row label="Bubble">
        <TypingDots label="Sam is typing" />
      </Row>
      <Row label="Named">
        <TypingName person={team.ana} />
      </Row>
      <Row label="Group">
        <TypingCrowd people={script[step].map((id) => team[id])} />
      </Row>
      <Row label="Assistant">
        <ComposingIndicator />
      </Row>
    </div>
  );
}
