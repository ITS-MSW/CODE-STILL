"use client";

import { MemberDirectory } from "@/components/screens/member-directory";
import { memberDirectory } from "@/demo/screens/member-directory";

export default function MemberDirectoryPreview() {
  return <MemberDirectory {...memberDirectory} className="h-svh w-full rounded-none border-0" />;
}
