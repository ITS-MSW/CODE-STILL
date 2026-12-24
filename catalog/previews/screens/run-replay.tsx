"use client";

import { RunReplay } from "@/components/screens/run-replay";
import { accounts, email, steps } from "@/demo/screens/run-replay";

export default function RunReplayPreview() {
  return (
    <RunReplay
      accounts={accounts}
      agentName="Renewal Scout"
      autoApproveAfter={12}
      email={email}
      model="standard"
      runId="run_8f3k21"
      steps={steps}
      task="Find team plans renewing this quarter that look at risk, and draft a note to each member's admin."
    />
  );
}
