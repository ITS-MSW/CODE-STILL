"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { XIcon } from "@/components/base/icons";
import { PeekPanel, PeekPanelBody, PeekPanelExpand, type PeekPanelSize } from "@/components/base/peek-panel";
import { Property, PropertyList } from "@/components/base/property-list";
import { StatusPill } from "@/components/base/status-pill";
import { members, statusTone } from "@/demo/members";
import { cn } from "@/lib/utils";

const money = (n: number) => new Intl.NumberFormat("en-IE", { currency: "EUR", maximumFractionDigits: 0, style: "currency" }).format(n);

export default function PeekPanelPreview() {
  const [open, setOpen] = React.useState<string | null>("m2");
  const [size, setSize] = React.useState<PeekPanelSize>("side");
  const root = React.useRef<HTMLDivElement>(null);
  const member = members.find((m) => m.id === open);
  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="relative h-[30rem] w-full overflow-hidden rounded-2xl border bg-background outline-none"
      onKeyDown={(e) => e.key === "Escape" && open && close()}
      ref={root}
      tabIndex={-1}
    >
      <ul className="flex h-full flex-col overflow-y-auto py-1">
        {members.map((m) => (
          <li key={m.id}>
            <button
              className={cn("focus-ring flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors duration-(--duration-fast)", m.id === open ? "bg-accent" : "hover:bg-accent/50")}
              onClick={() => setOpen(m.id)}
              type="button"
            >
              <GradientAvatar name={m.name} size="sm" />
              <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
              <span className="text-muted-foreground tabular-nums">{money(m.mrr)}</span>
            </button>
          </li>
        ))}
      </ul>
      <PeekPanel aria-label={member?.name} focusOnOpen draggable onClose={close} onSizeChange={setSize} open={!!member} size={size}>
        {member && (
          <>
            <div className="flex items-center gap-2 border-b py-2 pr-2 pl-4">
              <span className="min-w-0 flex-1 truncate font-medium text-sm">{member.name}</span>
              <PeekPanelExpand />
              <Button aria-label="Close" onClick={close} size="icon-xs" variant="ghost">
                <XIcon className="size-3.5" variant="stroke" />
              </Button>
            </div>
            <PeekPanelBody className="p-4">
              <PropertyList>
                <Property label="Status">
                  <StatusPill tone={statusTone[member.status]}>{member.status}</StatusPill>
                </Property>
                <Property label="Plan">{member.plan}</Property>
                <Property label="Location">{member.location}</Property>
                <Property label="Seats">{member.seats}</Property>
                <Property label="Monthly">{money(member.mrr)}</Property>
                <Property label="Owner">{member.owner}</Property>
                <Property label="Contact">{member.contact.name}</Property>
              </PropertyList>
            </PeekPanelBody>
          </>
        )}
      </PeekPanel>
    </div>
  );
}
