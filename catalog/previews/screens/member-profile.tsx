"use client";

import { MemberProfile } from "@/components/screens/member-profile";
import { memberProfile } from "@/demo/screens/member-profile";

export default function MemberProfilePreview() {
  return <MemberProfile {...memberProfile} className="min-h-svh w-full rounded-none border-0" />;
}
