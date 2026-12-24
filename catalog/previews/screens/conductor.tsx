"use client";

import { Conductor } from "@/components/screens/conductor";
import { agents, channels, fields, finish, handoffTo, script } from "@/demo/screens/conductor";

export default function ConductorPreview() {
  return <Conductor agents={agents} briefTitle="Opening brief" channelOptions={channels} fields={fields} finish={finish} handoffTo={handoffTo} script={script} />;
}
