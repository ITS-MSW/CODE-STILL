"use client";

import { ProjectTimeline } from "@/components/screens/project-timeline";
import { projectTimeline } from "@/demo/screens/project-timeline";

export default function ProjectTimelinePreview() {
  return <ProjectTimeline {...projectTimeline} className="h-svh w-full rounded-none border-0" />;
}
