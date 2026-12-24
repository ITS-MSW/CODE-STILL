"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { SparklesIcon } from "@/components/base/icons";
import { Notch, NotchProvider, useNotch } from "@/components/base/notch";
import { cn } from "@/lib/utils";

export interface NotchBarProps {
  workspace: string;
  user: string;
  children?: React.ReactNode;
  className?: string;
}

/**
 * An app's top bar built around the Notch: the workspace on the left,
 * you on the right, and in the middle the one place where the app speaks.
 * Use `useNotch()` anywhere under it.
 */
export function NotchBar({ workspace, user, children, className }: NotchBarProps) {
  return (
    <NotchProvider>
      <div className={cn("relative flex flex-col overflow-hidden rounded-2xl border bg-background", className)}>
        <header className="relative flex h-12 items-center justify-between border-b px-4">
          <span className="font-medium text-sm">{workspace}</span>
          <GradientAvatar name={user} size="md" />
          <Notch className="-top-px" position="absolute" />
        </header>
        <div className="flex-1">{children}</div>
      </div>
    </NotchProvider>
  );
}

/** A demo page under the bar: three actions that each speak through the Notch differently. */
export function NotchBarDemoActions() {
  const notch = useNotch();
  const thinking = ["Reading the Fjord Robotics invoices", "Checking the card on file", "Drafting a note to Tomás"];
  const askAgent = () => {
    const id = notch.show({ detail: thinking[0], kind: "agent", title: "Invoice chaser is working" });
    thinking.slice(1).forEach((line, i) => setTimeout(() => notch.update(id, { detail: line }), (i + 1) * 1300));
    setTimeout(() => notch.update(id, { detail: "Waiting for your approval", done: true, title: "Draft ready" }), thinking.length * 1300);
  };
  const save = () => {
    const id = notch.show({ kind: "saving", title: "Saving Riverside opening hours" });
    setTimeout(() => notch.update(id, { done: true, title: "Opening hours saved" }), 1100);
  };
  const remove = () => notch.show({ action: { label: "Undo", onAction: () => notch.show({ kind: "message", title: "Tour restored" }) }, kind: "message", title: "Tour with Saffron Foods cancelled" });
  return (
    <div className="flex flex-col items-center gap-3 p-10">
      <p className="text-muted-foreground text-sm">Everything below reports in the bar above, never in a corner.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={save} size="sm" variant="outline">
          Save hours
        </Button>
        <Button onClick={remove} size="sm" variant="outline">
          Cancel a tour
        </Button>
        <Button onClick={askAgent} size="sm">
          <SparklesIcon /> Chase the invoice
        </Button>
      </div>
    </div>
  );
}
