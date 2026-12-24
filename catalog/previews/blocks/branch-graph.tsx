"use client";

import { BranchGraph } from "@/components/blocks/branch-graph";
import { commits } from "@/demo/developer";

export default function BranchGraphPreview() {
  return <BranchGraph className="w-full max-w-3xl" commits={commits} />;
}
