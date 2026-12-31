"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { Progress, ProgressLabel, ProgressValue } from "@/components/base/progress";
import { SegmentedProgress } from "@/components/base/segmented-progress";

export { Progress, ProgressLabel, ProgressValue, SegmentedProgress };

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
const STEPS = 5;

/** The import's readings, played from the start on mount and on `play`. */
function useImport() {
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
  return { play, value };
}

export function ProgressTrialDemo() {
  const imported = useImport();
  const [step, setStep] = React.useState(2);
  const [complete, setComplete] = React.useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Progress value={imported.value}>
        <ProgressLabel>Importing members</ProgressLabel>
        <span className="flex items-center gap-1">
          <ProgressValue />
          <Button aria-label="Replay" className="-my-1 text-muted-foreground" onClick={imported.play} size="icon-xs" variant="ghost">
            <RotateCcwIcon />
          </Button>
        </span>
      </Progress>
      <Progress value={null}>
        <ProgressLabel>Syncing calendars</ProgressLabel>
      </Progress>
      <div className="flex flex-col gap-4">
        <SegmentedProgress complete={complete} current={step} steps={STEPS} />
        <div className="flex justify-between">
          <Button
            disabled={step === 1}
            onClick={() => {
              setComplete(false);
              setStep((s) => s - 1);
            }}
            size="sm"
            variant="ghost"
          >
            Back
          </Button>
          {step < STEPS ? (
            <Button onClick={() => setStep((s) => s + 1)} size="sm">
              Continue
            </Button>
          ) : (
            <Button disabled={complete} onClick={() => setComplete(true)} size="sm">
              Finish
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
