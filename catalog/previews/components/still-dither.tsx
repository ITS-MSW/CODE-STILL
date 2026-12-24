"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { InboxIcon, RotateCwIcon } from "@/components/base/icons";
import { StillDither, StillLoad } from "@/components/base/still-dither";

/** The two places dither is allowed: a loading area, and an empty state. */
export default function StillDitherPreview() {
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    if (!loading) return;
    const id = setTimeout(() => setLoading(false), 2200);
    return () => clearTimeout(id);
  }, [loading]);

  return (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-2 rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="font-medium text-sm">Loading</p>
          <Button aria-label="Load again" disabled={loading} onClick={() => setLoading(true)} size="icon" variant="ghost">
            <RotateCwIcon variant="stroke" />
          </Button>
        </div>
        <StillLoad className="h-36 rounded-lg" label="Reading this week's bookings" loading={loading}>
          <div className="flex h-36 flex-col justify-between rounded-lg border p-3">
            <p className="text-muted-foreground text-xs">Bookings this week</p>
            <p className="font-semibold text-3xl tabular-nums">1,284</p>
            <p className="text-success text-xs">12% more than last week</p>
          </div>
        </StillLoad>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border bg-card p-4">
        <p className="font-medium text-sm">Empty</p>
        <div className="relative flex h-36 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border text-center">
          <StillDither className="absolute inset-0" density={0.3} shape="pool" />
          <span className="relative flex size-9 items-center justify-center rounded-lg border bg-card shadow-sm">
            <InboxIcon className="size-4.5 text-muted-foreground" />
          </span>
          <p className="relative text-sm">No requests waiting</p>
          <p className="relative text-muted-foreground text-xs">New member requests will land here</p>
        </div>
      </div>
    </div>
  );
}
