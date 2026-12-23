"use client";

import { InboxList } from "@/components/blocks/inbox-list";
import { conversations } from "@/demo/operations";

export default function InboxListPreview() {
  return (
    <div className="w-full max-w-lg">
      <InboxList items={conversations} />
    </div>
  );
}
