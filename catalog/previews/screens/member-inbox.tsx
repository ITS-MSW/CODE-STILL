"use client";

import { MemberInbox } from "@/components/screens/member-inbox";
import { memberInbox } from "@/demo/screens/member-inbox";

export default function MemberInboxPreview() {
  return <MemberInbox {...memberInbox} className="h-svh w-full rounded-none border-0" />;
}
