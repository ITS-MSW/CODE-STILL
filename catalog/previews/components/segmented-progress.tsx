"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { SegmentedProgress } from "@/components/base/segmented-progress";

const STEPS = 5;

export default function SegmentedProgressPreview() {
  const [step, setStep] = React.useState(2);
  const [complete, setComplete] = React.useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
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
  );
}
