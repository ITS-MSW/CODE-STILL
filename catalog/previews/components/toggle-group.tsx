import { BoldIcon, ItalicIcon, LayoutGridIcon, ListIcon, UnderlineIcon, KanbanIcon } from "@/components/base/icons";
import { Toggle, ToggleGroup } from "@/components/base/toggle";

export default function ToggleGroupPreview() {
  return (
    <div className="flex flex-col items-center gap-4">
      <ToggleGroup aria-label="Text style" multiple>
        <Toggle aria-label="Bold" value="bold">
          <BoldIcon variant="stroke" />
        </Toggle>
        <Toggle aria-label="Italic" value="italic">
          <ItalicIcon variant="stroke" />
        </Toggle>
        <Toggle aria-label="Underline" value="underline">
          <UnderlineIcon variant="stroke" />
        </Toggle>
      </ToggleGroup>
      <ToggleGroup aria-label="Layout" defaultValue={["list"]} deselectable={false}>
        <Toggle value="list" variant="outline">
          <ListIcon />
          List
        </Toggle>
        <Toggle value="board" variant="outline">
          <KanbanIcon />
          Board
        </Toggle>
        <Toggle value="grid" variant="outline">
          <LayoutGridIcon />
          Grid
        </Toggle>
      </ToggleGroup>
      <Toggle defaultPressed>Show archived</Toggle>
    </div>
  );
}
