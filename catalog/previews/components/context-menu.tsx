"use client";

import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuPopup,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/base/context-menu";

export default function ContextMenuPreview() {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-32 w-full max-w-sm items-center justify-center rounded-xl border border-dashed bg-background text-muted-foreground text-sm">
        Right-click a booking
      </ContextMenuTrigger>
      <ContextMenuPopup>
        <ContextMenuItem>Open booking</ContextMenuItem>
        <ContextMenuItem>Move to another room</ContextMenuItem>
        <ContextMenuItem>Duplicate</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive">Cancel booking</ContextMenuItem>
      </ContextMenuPopup>
    </ContextMenu>
  );
}
