import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/components/base/meter";
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/base/progress";
import { Spinner } from "@/components/base/spinner";

export default function ProgressPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Meter value={86}>
        <div className="flex items-center justify-between gap-2">
          <MeterLabel>Desk occupancy</MeterLabel>
          <MeterValue />
        </div>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
      <Progress value={40}>
        <div className="flex items-center justify-between gap-2">
          <ProgressLabel>Importing members</ProgressLabel>
          <ProgressValue />
        </div>
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Spinner />
        Syncing calendars…
      </div>
    </div>
  );
}
