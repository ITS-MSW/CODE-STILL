import { CountBadge } from "@/components/base/count-badge";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { StatusPill } from "@/components/base/status-pill";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/base/table";
import type { PreviewProps } from "@/catalog/types";
import { members, statusTone } from "@/demo/members";
import { worstCompany } from "@/demo/worst";
import { sample } from "../sample";

const usd = new Intl.NumberFormat("en-US", { currency: "USD", maximumFractionDigits: 0, style: "currency" });

export default function TablePreview({ data }: PreviewProps) {
  const rows = sample(data, members.slice(0, 5), [
    { ...members[0], mrr: 12_345_678, name: worstCompany, seats: 1284 },
    ...members.slice(1, 3),
  ]);
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-xl border bg-background">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Seats</TableHead>
            <TableHead className="text-right">MRR</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="max-w-56">
                <div className="flex min-w-0 items-center gap-2">
                  <GradientAvatar name={m.name} shape="square" size="sm" />
                  <span className="truncate font-medium" title={m.name}>
                    {m.name}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <StatusPill tone={statusTone[m.status]}>{m.status}</StatusPill>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <CountBadge count={m.seats} variant="plain" />
              </TableCell>
              <TableCell className="text-right tabular-nums">{usd.format(m.mrr)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
