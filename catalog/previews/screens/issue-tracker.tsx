"use client";

import { IssueTracker } from "@/components/screens/issue-tracker";
import { issueTracker } from "@/demo/screens/issue-tracker";

export default function IssueTrackerPreview() {
  return <IssueTracker {...issueTracker} className="h-svh w-full rounded-none border-0" />;
}
