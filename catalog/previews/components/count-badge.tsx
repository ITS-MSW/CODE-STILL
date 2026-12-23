import { InboxIcon, MessageSquareIcon, MailIcon } from "@/components/base/icons";
import { CountBadge } from "@/components/base/count-badge";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function CountBadgePreview({ data }: PreviewProps) {
  const counts = sample(data, [39, 17, 6], [0, 1_284_000, 1]);
  const items = [
    { icon: InboxIcon, label: "Inbox" },
    { icon: MessageSquareIcon, label: "Messages" },
    { icon: MailIcon, label: "Emails" },
  ];
  return (
    <div className="flex w-52 flex-col gap-0.5 rounded-xl border bg-sidebar p-2">
      {items.map(({ icon: Icon, label }, i) => (
        <div className="flex h-7 items-center gap-2 rounded-md px-2 text-sidebar-foreground text-sm" key={label}>
          <Icon className="size-4 shrink-0" />
          <span className="flex-1 truncate">{label}</span>
          {counts[i] > 0 && <CountBadge count={counts[i]} />}
        </div>
      ))}
      <div className="mt-2 flex items-center gap-2 px-2 text-muted-foreground text-xs">
        Unread <CountBadge count={4} variant="accent" />
      </div>
    </div>
  );
}
