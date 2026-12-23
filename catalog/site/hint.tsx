import type * as React from "react";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";

/** Wraps a control in a tooltip that names it. `render` is the control. */
export function Hint({
  label,
  shortcut,
  render,
  children,
}: {
  label: string;
  shortcut?: string;
  render: React.ReactElement;
  children?: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={render}>{children}</TooltipTrigger>
      <TooltipContent>
        {label}
        {shortcut && <TooltipShortcut>{shortcut}</TooltipShortcut>}
      </TooltipContent>
    </Tooltip>
  );
}
