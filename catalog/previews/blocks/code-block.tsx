"use client";

import { CodeBlock } from "@/components/blocks/code-block";

const files = [
  {
    code: `import { db } from "@/lib/db";

// A hold keeps a desk for one member while they pay.
export const HOLD_MINUTES = 15;

export async function holdDesk(deskId: string, memberId: string) {
  const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000);
  await db.deskHolds.deleteMany({ memberId });
  return db.deskHolds.create({ deskId, expiresAt, memberId });
}

export async function releaseExpired() {
  return db.deskHolds.deleteMany({ expiresAt: { lt: new Date() } });
}
`,
    language: "ts" as const,
    name: "lib/holds.ts",
  },
  {
    code: `-- One hold per member; expired holds are swept every minute.
create table desk_holds (
  id uuid primary key default gen_random_uuid(),
  desk_id uuid not null references desks (id),
  member_id uuid not null references members (id),
  expires_at timestamptz not null
);

create unique index desk_holds_member on desk_holds (member_id);
`,
    language: "sql" as const,
    name: "0042_desk_holds.sql",
  },
];

export default function CodeBlockPreview() {
  return <CodeBlock className="w-full max-w-2xl" files={files} />;
}
