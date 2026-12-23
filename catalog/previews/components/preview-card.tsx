"use client";

import { GradientAvatar } from "@/components/base/gradient-avatar";
import { PreviewCard, PreviewCardPopup, PreviewCardTrigger } from "@/components/base/preview-card";
import { StatusPill } from "@/components/base/status-pill";

export default function PreviewCardPreview() {
  return (
    <p className="max-w-xs text-center text-muted-foreground text-sm">
      Renewal owned by{" "}
      <PreviewCard>
        <PreviewCardTrigger className="font-medium text-foreground underline decoration-border underline-offset-4" href="#">
          Northwind Analytics
        </PreviewCardTrigger>
        <PreviewCardPopup className="w-72">
          <div className="flex items-center gap-3">
            <GradientAvatar name="Northwind Analytics" shape="square" size="xl" />
            <div className="min-w-0">
              <div className="truncate font-medium text-sm">Northwind Analytics</div>
              <div className="text-muted-foreground text-xs">Private office · 24 seats</div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <StatusPill tone="green">Active</StatusPill>
            <span className="text-muted-foreground">$9,600 / mo</span>
          </div>
        </PreviewCardPopup>
      </PreviewCard>
    </p>
  );
}
