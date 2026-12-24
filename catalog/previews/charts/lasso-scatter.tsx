"use client";

import { LassoScatter } from "@/components/charts/lasso-scatter";
import { deskUse } from "@/demo/charts";

const points = deskUse.map((m) => ({ ...m, label: m.name, x: m.desks, y: m.use }));
const pct = (n: number) => `${Math.round(n * 100)}%`;

function describe(picked: typeof points) {
  const desks = picked.reduce((n, p) => n + p.desks, 0);
  const used = picked.reduce((n, p) => n + p.desks * p.use, 0);
  return (
    <>
      <span className="font-medium">{picked.length === 1 ? picked[0].name : `${picked.length} members`}</span>{" "}
      <span className="text-muted-foreground">
        · {desks} desks · {pct(used / desks)} used, so about {Math.round(desks - used)} sit empty
      </span>
    </>
  );
}

export default function LassoScatterPreview() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Desks paid for, against desks used</p>
        <p className="text-muted-foreground text-xs">40 members, average over November</p>
      </div>
      <LassoScatter
        aria-label="Members by desks and use"
        describe={describe}
        formatX={(n) => String(n)}
        formatY={pct}
        points={points}
        xDomain={[0, 120]}
        xLabel="Desks"
        yDomain={[0, 1]}
        yLabel="Use"
      />
    </div>
  );
}
