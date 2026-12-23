import { AtSignIcon, BoldIcon, ItalicIcon, LinkIcon, ListIcon, UnderlineIcon } from "@/components/base/icons";
import { Toggle } from "@/components/base/toggle";
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/base/toolbar";

export default function ToolbarPreview() {
  return (
    <Toolbar aria-label="Formatting">
      <ToolbarGroup aria-label="Text style" className="flex gap-0.5">
        <Toggle aria-label="Bold" size="default">
          <BoldIcon variant="stroke" />
        </Toggle>
        <Toggle aria-label="Italic">
          <ItalicIcon variant="stroke" />
        </Toggle>
        <Toggle aria-label="Underline">
          <UnderlineIcon variant="stroke" />
        </Toggle>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Bulleted list">
        <ListIcon variant="stroke" />
      </ToolbarButton>
      <ToolbarButton aria-label="Add link">
        <LinkIcon variant="stroke" />
      </ToolbarButton>
      <ToolbarButton aria-label="Mention someone">
        <AtSignIcon variant="stroke" />
      </ToolbarButton>
    </Toolbar>
  );
}
