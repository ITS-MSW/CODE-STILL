import { CalendarIcon, KanbanIcon, ListIcon } from "@/components/base/icons";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function SegmentedControlPreview({ data }: PreviewProps) {
  const third = sample(data, "Calendar", "Benachrichtigungen");
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl aria-label="Billing" defaultValue="monthly">
        <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
        <SegmentedControlItem value="quarterly">Quarterly</SegmentedControlItem>
        <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl aria-label="View" defaultValue="list">
        <SegmentedControlItem size="sm" value="list">
          <ListIcon />
          List
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="board">
          <KanbanIcon />
          Board
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="calendar">
          <CalendarIcon />
          {third}
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}
