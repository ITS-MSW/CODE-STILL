import { GradientAvatar } from "@/components/base/gradient-avatar";
import { StatusPill } from "@/components/base/status-pill";
import { members, statusTone } from "@/demo/members";

function Rows({ density }: { density: "comfortable" | "compact" }) {
  return (
    <div className="flex-1 rounded-xl border bg-background" data-density={density === "compact" ? "compact" : undefined}>
      <div className="border-b px-3 py-2 font-mono text-2xs text-muted-foreground uppercase tracking-wider">
        {density} · --row-height
      </div>
      {members.slice(0, 5).map((m) => (
        <div className="flex h-(--row-height) items-center gap-2 border-b px-3 text-sm last:border-0" key={m.id}>
          <GradientAvatar name={m.name} shape="square" size="sm" />
          <span className="flex-1 truncate">{m.name}</span>
          <StatusPill tone={statusTone[m.status]}>{m.status}</StatusPill>
        </div>
      ))}
    </div>
  );
}

export default function DensityPreview() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4 sm:flex-row">
      <Rows density="comfortable" />
      <Rows density="compact" />
    </div>
  );
}
