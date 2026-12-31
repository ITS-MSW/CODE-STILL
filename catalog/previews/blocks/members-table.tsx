"use client";

import { MembersTable, type MemberRow } from "@/components/blocks/members-table";
import { healthLevel, members, statusTone } from "@/demo/members";

const rows: MemberRow[] = members.map((m) => ({
  health: { label: m.health, level: healthLevel[m.health] },
  id: m.id,
  location: m.location,
  mrr: m.mrr,
  name: m.name,
  plan: m.plan,
  seats: m.seats,
  status: { label: m.status, tone: statusTone[m.status] },
}));

export default function MembersTablePreview() {
  return (
    <div className="w-full max-w-5xl">
      <MembersTable pageSize={5} rows={rows} />
    </div>
  );
}
