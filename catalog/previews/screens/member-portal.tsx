"use client";

import { MemberPortal } from "@/components/screens/member-portal";
import { memberPortal } from "@/demo/screens/member-portal";

export default function MemberPortalPreview() {
  return <MemberPortal {...memberPortal} className="h-svh w-full rounded-none border-0" />;
}
