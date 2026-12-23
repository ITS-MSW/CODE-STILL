"use client";

import { BellIcon } from "lucide-react";
import { Button } from "@/components/base/button";
import { Popover, PopoverDescription, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/base/popover";

export default function PopoverPreview() {
  return (
    <Popover>
      <PopoverTrigger render={<Button size="sm" variant="outline" />}>
        <BellIcon />
        Reminders
      </PopoverTrigger>
      <PopoverPopup className="w-72">
        <PopoverTitle className="text-sm">Renewal reminders</PopoverTitle>
        <PopoverDescription className="mt-1">
          The owner hears about a renewal 60 days ahead, then every Monday until it’s signed.
        </PopoverDescription>
      </PopoverPopup>
    </Popover>
  );
}
