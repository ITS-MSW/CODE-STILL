"use client";

import { KanbanIcon, LayoutGridIcon, ListIcon, StarIcon } from "lucide-react";
import { Toggle } from "@/components/base/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/base/toggle-group";

export default function ToggleGroupPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <ToggleGroup aria-label="Layout" defaultValue={["board"]}>
        <ToggleGroupItem aria-label="Grid" value="grid">
          <LayoutGridIcon />
        </ToggleGroupItem>
        <ToggleGroupItem aria-label="Board" value="board">
          <KanbanIcon />
        </ToggleGroupItem>
        <ToggleGroupItem aria-label="List" value="list">
          <ListIcon />
        </ToggleGroupItem>
      </ToggleGroup>
      <Toggle aria-label="Favorite" variant="outline">
        <StarIcon />
        Favorite
      </Toggle>
    </div>
  );
}
