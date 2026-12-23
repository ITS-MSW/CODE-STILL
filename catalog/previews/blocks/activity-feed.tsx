"use client";

import { ActivityFeed } from "@/components/blocks/activity-feed";
import { memberActivity } from "@/demo/operations";

export default function ActivityFeedPreview() {
  return (
    <div className="w-full max-w-md rounded-xl border bg-card p-5">
      <ActivityFeed items={memberActivity} />
    </div>
  );
}
