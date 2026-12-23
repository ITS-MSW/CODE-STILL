import { Meter, MeterLabel, MeterValue } from "@/components/base/meter";
import { Progress, ProgressLabel, ProgressValue } from "@/components/base/progress";
import { Spinner } from "@/components/base/spinner";

export default function ProgressPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Meter value={86}>
        <MeterLabel>Desk occupancy</MeterLabel>
        <MeterValue />
      </Meter>
      <Progress value={40}>
        <ProgressLabel>Importing members</ProgressLabel>
        <ProgressValue />
      </Progress>
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Spinner />
        Syncing calendars…
      </div>
    </div>
  );
}
