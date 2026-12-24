"use client";

import { IssueTracker } from "@/components/screens/issue-tracker";
import { issues, labels, people, team } from "@/demo/screens/issue-tracker";

export default function IssueTrackerPreview() {
  return <IssueTracker cycle={{ ends: "Oct 30", left: "6 days left", name: "Week 43" }} issues={issues} labels={labels} me="maya" people={people} team={team} workspace="Meridian Works" />;
}
