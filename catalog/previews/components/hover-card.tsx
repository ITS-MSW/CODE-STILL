import { GradientAvatar } from "@/components/base/gradient-avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/base/hover-card";
import { StatusPill } from "@/components/base/status-pill";
import { members, statusTone } from "@/demo/members";
import { worstCompany } from "@/demo/worst";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function HoverCardPreview({ data }: PreviewProps) {
  const member = members[0];
  const name = sample(data, member.name, worstCompany);
  return (
    <p className="max-w-sm text-muted-foreground text-sm">
      Renewal for{" "}
      <HoverCard>
        <HoverCardTrigger
          render={<a className="focus-ring rounded-xs font-medium text-foreground underline decoration-border-strong underline-offset-4" href="#member" />}
        >
          {name}
        </HoverCardTrigger>
        <HoverCardContent className="flex gap-3">
          <GradientAvatar name={name} shape="square" size="lg" />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="truncate font-medium">{name}</div>
            <div className="text-muted-foreground text-xs">
              {member.plan} · {member.seats} seats · {member.location}
            </div>
            <StatusPill className="mt-1 w-fit" tone={statusTone[member.status]}>
              {member.status}
            </StatusPill>
          </div>
        </HoverCardContent>
      </HoverCard>{" "}
      is due in January.
    </p>
  );
}
