"use client";

import { useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { type ErrorKind, ErrorPage } from "@/components/blocks/error-page";

const pages: Record<ErrorKind, React.ComponentProps<typeof ErrorPage>> = {
  forbidden: {
    description: "Billing settings are open to workspace owners and finance admins. Ask Lina Haddad to give you access.",
    kind: "forbidden",
    primary: { label: "Request access" },
    secondary: { label: "Back to dashboard" },
    title: "You can’t open billing yet",
  },
  maintenance: {
    description: "We’re moving bookings to a faster database. Your data is safe, and members can still open doors with their passes.",
    kind: "maintenance",
    progress: { label: "Back by 07:30 UTC", value: 0.64 },
    secondary: { label: "Open status page" },
    title: "Down for planned maintenance",
  },
  server: {
    description: "The invoices page didn’t load. It’s on our side, not yours, and the team has been told.",
    kind: "server",
    primary: { label: "Try again" },
    reference: "err_7Hq2KxP4",
    secondary: { label: "Contact support" },
    title: "Something broke on our end",
  },
};

export default function ErrorPagePreview() {
  const [kind, setKind] = useState<ErrorKind>("forbidden");
  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-2">
      <SegmentedControl aria-label="Error" onValueChange={(v) => v && setKind(v as ErrorKind)} value={kind}>
        <SegmentedControlItem size="sm" value="forbidden">403</SegmentedControlItem>
        <SegmentedControlItem size="sm" value="server">500</SegmentedControlItem>
        <SegmentedControlItem size="sm" value="maintenance">Maintenance</SegmentedControlItem>
      </SegmentedControl>
      <ErrorPage key={kind} {...pages[kind]} />
    </div>
  );
}
