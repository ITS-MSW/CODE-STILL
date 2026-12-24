"use client";

import { Rating } from "@/components/base/rating";

export default function RatingPreview() {
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-xl border bg-card px-4 py-5 text-center">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">How was Meeting Room B?</p>
        <p className="text-muted-foreground text-xs">Atlas House · today, 10:00 – 11:30</p>
      </div>
      <Rating aria-label="Room rating" defaultValue={4} />
    </div>
  );
}
