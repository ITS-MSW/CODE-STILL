import { CalendarIcon } from "@/components/base/icons";
import { Button } from "@/components/base/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";

export default function EmptyPreview() {
  return (
    <Empty className="max-w-sm">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarIcon />
        </EmptyMedia>
        <EmptyTitle>No meetings yet</EmptyTitle>
        <EmptyDescription>A tour or a discovery call is usually the next step for a new lead.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">Schedule a meeting</Button>
      </EmptyContent>
    </Empty>
  );
}
