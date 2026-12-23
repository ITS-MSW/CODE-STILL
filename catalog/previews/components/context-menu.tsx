import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuSeparator } from "@/components/base/menu";

export default function ContextMenuPreview() {
  return (
    <Menu>
      <MenuContextTrigger className="flex h-32 w-full max-w-sm select-none items-center justify-center rounded-xl border border-dashed bg-card text-muted-foreground text-sm">
        Right-click a booking
      </MenuContextTrigger>
      <MenuContent>
        <MenuItem value="open">Open booking</MenuItem>
        <MenuItem value="move">Move to another room</MenuItem>
        <MenuItem shortcut="mod+d" value="duplicate">
          Duplicate
        </MenuItem>
        <MenuSeparator />
        <MenuItem destructive value="cancel">
          Cancel booking
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
