"use client";

import { WorkflowReplay } from "@/components/screens/workflow-replay";
import { workflowReplay } from "@/demo/screens/workflow-replay";

export default function WorkflowReplayPreview() {
  return <WorkflowReplay {...workflowReplay} className="w-full" />;
}
