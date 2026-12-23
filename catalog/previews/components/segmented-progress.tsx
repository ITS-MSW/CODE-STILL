"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { SegmentedProgress } from "@/components/base/segmented-progress";

export default function SegmentedProgressPreview() {
  const [step, setStep] = React.useState(2);
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <SegmentedProgress current={step} steps={5} />
      <div className="flex justify-between">
        <Button disabled={step === 1} onClick={() => setStep((s) => s - 1)} size="sm" variant="ghost">
          Back
        </Button>
        <Button disabled={step === 5} onClick={() => setStep((s) => s + 1)} size="sm">
          Continue
        </Button>
      </div>
    </div>
  );
}
