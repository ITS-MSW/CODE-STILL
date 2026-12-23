import { Button } from "@/components/base/button";
import { ArchiveIcon, PencilIcon, Trash2Icon } from "@/components/base/icons";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";

const actions = [
  { icon: PencilIcon, label: "Edit", shortcut: "E" },
  { icon: ArchiveIcon, label: "Archive", shortcut: "A" },
  { icon: Trash2Icon, label: "Delete", shortcut: "⌫" },
];

export default function TooltipPreview() {
  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card p-1 shadow-xs">
      {actions.map(({ icon: Icon, label, shortcut }) => (
        <Tooltip key={label}>
          <TooltipTrigger render={<Button aria-label={label} size="icon" variant="ghost" />}>
            <Icon />
          </TooltipTrigger>
          <TooltipContent>
            {label}
            <TooltipShortcut>{shortcut}</TooltipShortcut>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
