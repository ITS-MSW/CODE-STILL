"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { Meter, MeterLabel, MeterValue } from "@/components/base/meter";
import { Progress, ProgressLabel, ProgressValue } from "@/components/base/progress";

/** Readings an import gives off, in order, with the wait before each. */
const IMPORT: [number, number][] = [
  [0, 0],
  [14, 500],
  [31, 700],
  [38, 450],
  [62, 800],
  [79, 600],
  [93, 700],
  [100, 650],
];

export default function ProgressPreview() {
  const [value, setValue] = React.useState(0);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const schedule = React.useCallback(() => {
    clearTimeout(timer.current);
    let at = 1;
    const next = () => {
      setValue(IMPORT[at][0]);
      at += 1;
      if (at < IMPORT.length) timer.current = setTimeout(next, IMPORT[at][1]);
    };
    timer.current = setTimeout(next, IMPORT[at][1]);
  }, []);
  React.useEffect(() => {
    schedule();
    return () => clearTimeout(timer.current);
  }, [schedule]);
  const play = () => {
    setValue(0);
    schedule();
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Meter value={86}>
        <MeterLabel>Desk occupancy</MeterLabel>
        <MeterValue />
      </Meter>
      <Progress value={value}>
        <ProgressLabel>Importing members</ProgressLabel>
        <span className="flex items-center gap-1">
          <ProgressValue />
          <Button aria-label="Replay" className="-my-1 text-muted-foreground" onClick={play} size="icon-xs" variant="ghost">
            <RotateCcwIcon />
          </Button>
        </span>
      </Progress>
      <Progress value={null}>
        <ProgressLabel>Syncing calendars</ProgressLabel>
      </Progress>
    </div>
  );
}
