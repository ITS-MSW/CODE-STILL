import { PRIORITIES, PriorityIndicator, SignalBars } from "@/components/base/signal-bars";

const health = [
  { label: "Excellent", level: 4, tone: "text-success" },
  { label: "Good", level: 3, tone: "text-success" },
  { label: "Normal", level: 2, tone: "text-info" },
  { label: "At risk", level: 1, tone: "text-warning" },
  { label: "Churning", level: 0, tone: "text-destructive" },
];

export default function SignalBarsPreview() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap justify-center gap-4">
        {PRIORITIES.map((p) => (
          <PriorityIndicator key={p} priority={p} showLabel />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {health.map((h) => (
          <div className="flex w-20 flex-col items-center gap-2 rounded-lg border bg-background p-2.5 text-xs" key={h.label}>
            <SignalBars className={h.tone} label={`Account health: ${h.label}`} level={h.level} />
            {h.label}
          </div>
        ))}
      </div>
    </div>
  );
}
