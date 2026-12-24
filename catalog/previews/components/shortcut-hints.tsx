"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Kbd } from "@/components/base/kbd";
import { ShortcutHints } from "@/components/base/shortcut-hints";

export default function ShortcutHintsPreview() {
  const [last, setLast] = React.useState("Nothing yet");
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <ShortcutHints className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <p className="font-medium text-sm">Bookings · Atlas House</p>
            <p className="text-muted-foreground text-xs">Thursday, 14 rooms free</p>
          </div>
          <div className="flex gap-1.5">
            <Button data-shortcut="F" onClick={() => setLast("Filter")} size="sm" variant="ghost">
              Filter
            </Button>
            <Button data-shortcut="E" onClick={() => setLast("Export")} size="sm" variant="outline">
              Export
            </Button>
            <Button data-shortcut="B" onClick={() => setLast("New booking")} size="sm">
              New booking
            </Button>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5 border-t pt-4">
          <Button data-shortcut="T" onClick={() => setLast("Today")} size="sm" variant="outline">
            Today
          </Button>
          <Button data-shortcut="W" onClick={() => setLast("Week")} size="sm" variant="ghost">
            Week
          </Button>
          <Button data-shortcut="M" onClick={() => setLast("Month")} size="sm" variant="ghost">
            Month
          </Button>
        </div>
      </ShortcutHints>
      <p className="flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
        Hold <Kbd>⌥</Kbd> to see the shortcuts. Last used: <span className="font-medium text-foreground">{last}</span>
      </p>
    </div>
  );
}
