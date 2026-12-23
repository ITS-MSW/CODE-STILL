import { Badge } from "@/components/base/badge";
import { StatusPill } from "@/components/base/status-pill";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function StatusPillPreview({ data }: PreviewProps) {
  const long = sample(data, "Awaiting signature", "Invitation expired 12 days ago");
  return (
    <div className="flex max-w-lg flex-col items-center gap-4">
      <div className="flex flex-wrap justify-center gap-2">
        <StatusPill tone="blue">Qualified</StatusPill>
        <StatusPill tone="green">Paid</StatusPill>
        <StatusPill tone="orange">Expiring</StatusPill>
        <StatusPill tone="red">Overdue</StatusPill>
        <StatusPill tone="violet">Viewed</StatusPill>
        <StatusPill tone="amber">{long}</StatusPill>
        <StatusPill live tone="green">
          Live
        </StatusPill>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <StatusPill variant="outline">Draft</StatusPill>
        <StatusPill tone="violet" variant="outline">
          Viewed ×2
        </StatusPill>
        <StatusPill tone="blue" variant="plain">
          In progress
        </StatusPill>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Badge variant="success">Succeeded</Badge>
        <Badge variant="warning">Pending</Badge>
        <Badge variant="destructive">Failed</Badge>
        <Badge variant="info">New</Badge>
        <Badge variant="outline">Plan</Badge>
      </div>
    </div>
  );
}
