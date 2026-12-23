import { RelativeTime } from "@/components/base/relative-time";
import { day } from "@/demo/dates";

const rows = [
  { date: day(0, 14), label: "Quarterly business review" },
  { date: day(1, 10, 20), label: "Contract extension meeting" },
  { date: day(-3), label: "Invoice INV-00029 due" },
  { date: day(186), label: "CT-1043 renews" },
];

export default function RelativeTimePreview() {
  return (
    <div className="flex w-72 flex-col divide-y rounded-xl border bg-background">
      {rows.map((r) => (
        <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm" key={r.label}>
          <span className="truncate">{r.label}</span>
          <RelativeTime className="shrink-0 text-muted-foreground" date={r.date} />
        </div>
      ))}
    </div>
  );
}
