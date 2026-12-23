"use client";

import { BoldIcon, ItalicIcon, LinkIcon, ListIcon, UnderlineIcon } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/base/toggle-group";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/base/toolbar";

export default function ToolbarPreview() {
  return (
    <Toolbar aria-label="Formatting">
      <ToggleGroup className="border-none p-0" defaultValue={["bold"]} multiple>
        <ToolbarButton aria-label="Bold" render={<ToggleGroupItem value="bold" />}>
          <BoldIcon />
        </ToolbarButton>
        <ToolbarButton aria-label="Italic" render={<ToggleGroupItem value="italic" />}>
          <ItalicIcon />
        </ToolbarButton>
        <ToolbarButton aria-label="Underline" render={<ToggleGroupItem value="underline" />}>
          <UnderlineIcon />
        </ToolbarButton>
      </ToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Bulleted list">
        <ListIcon />
      </ToolbarButton>
      <ToolbarButton aria-label="Link">
        <LinkIcon />
      </ToolbarButton>
    </Toolbar>
  );
}
