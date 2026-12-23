"use client";

import { ArchiveIcon, LinkIcon, StarIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/base/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/base/tooltip";

const actions = [
  { icon: StarIcon, label: "Add to favorites" },
  { icon: LinkIcon, label: "Copy link" },
  { icon: ArchiveIcon, label: "Archive" },
  { icon: Trash2Icon, label: "Delete" },
];

export default function TooltipPreview() {
  return (
    <div className="flex gap-1 rounded-lg border bg-background p-1 shadow-xs">
      {actions.map(({ icon: Icon, label }) => (
        <Tooltip key={label}>
          <TooltipTrigger render={<Button aria-label={label} size="icon-sm" variant="ghost" />}>
            <Icon />
          </TooltipTrigger>
          <TooltipPopup>{label}</TooltipPopup>
        </Tooltip>
      ))}
    </div>
  );
}
