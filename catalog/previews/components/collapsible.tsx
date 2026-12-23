"use client";

import { ChevronDownIcon } from "@/components/base/icons";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/base/collapsible";

export default function CollapsiblePreview() {
  return (
    <Collapsible className="w-full max-w-xs rounded-xl border bg-background p-3">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between font-medium text-sm data-panel-open:[&_svg]:rotate-180">
        Other tickets from Straits Digital
        <ChevronDownIcon className="size-4 text-muted-foreground transition-transform duration-(--duration-base)" />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <ul className="flex flex-col gap-1.5 pt-3 text-muted-foreground text-sm">
          <li>Can’t sign in after the password reset</li>
          <li>Calendar sync shows meetings twice</li>
          <li>Need a W-9 and a vendor form</li>
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}
