"use client";

import { IssueTracker } from "@/components/screens/issue-tracker";
import { issues, labels, people, team } from "@/demo/screens/issue-tracker";

export default function IssueTrackerPreview() {
  return <IssueTracker issues={issues} labels={labels} me="maya" people={people} team={team} />;
}
