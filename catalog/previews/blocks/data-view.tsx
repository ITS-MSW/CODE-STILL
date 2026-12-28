"use client";

import * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CirclePauseIcon, Repeat2Icon } from "@/components/base/icons";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewColumn, DataViewHighlight, type DataViewSavedView, type DataViewState } from "@/components/blocks/data-view";
import type { PreviewProps } from "@/catalog/types";
import { type CompanyHealth, type CompanyStatus, companyHealth, companyStatuses, dataViewToday, type MemberCompany, memberCompanies, worstMemberCompanies } from "@/demo/data-view";
import { cn } from "@/lib/utils";

const STATUS_TONE: Record<CompanyStatus, StatusTone> = { Active: "green", Ending: "red", Onboarding: "blue", Paused: "gray", Renewing: "orange" };
const HEALTH_TONE: Record<CompanyHealth, string> = { "At risk": "text-destructive", Steady: "text-muted-foreground", Thriving: "text-success", Watch: "text-warning-foreground" };

const euro = new Intl.NumberFormat("en-IE", { currency: "EUR", maximumFractionDigits: 0, style: "currency" });
const days = (d: string) => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${dataViewToday}T00:00:00Z`)) / 86_400_000);
const shortDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });

const columns: DataViewColumn<MemberCompany>[] = [
  {
    id: "name",
    label: "Company",
    render: (c, { query }) => (
      <span className="flex min-w-0 items-center gap-2">
        <GradientAvatar className="shrink-0" name={c.name} shape="square" size="sm" />
        <span className="truncate">
          <DataViewHighlight query={query} text={c.name} />
        </span>
      </span>
    ),
    value: (c) => c.name,
    width: 220,
  },
  {
    filter: "select",
    group: true,
    id: "status",
    label: "Status",
    options: companyStatuses,
    render: (c) => <StatusPill tone={STATUS_TONE[c.status]}>{c.status}</StatusPill>,
    renderValue: (v) => <StatusPill tone={STATUS_TONE[v as CompanyStatus]}>{v}</StatusPill>,
    value: (c) => c.status,
  },
  { filter: "select", group: true, id: "location", label: "Location", options: ["Atlas House", "Riverside", "Canal Studio"], value: (c) => c.location },
  { filter: "select", group: true, id: "plan", label: "Plan", value: (c) => c.plan },
  {
    filter: "select",
    group: true,
    id: "owner",
    label: "Owner",
    render: (c) => (
      <span className="flex items-center gap-1.5">
        <GradientAvatar name={c.owner} size="xs" />
        <span className="text-muted-foreground">{c.owner.split(" ")[0]}</span>
      </span>
    ),
    renderValue: (v) => (
      <span className="flex items-center gap-1.5">
        <GradientAvatar name={v} size="xs" />
        {v}
      </span>
    ),
    value: (c) => c.owner,
  },
  {
    filter: "select",
    group: true,
    id: "health",
    label: "Health",
    options: companyHealth,
    render: (c) => <span className={cn("text-xs", HEALTH_TONE[c.health])}>{c.health}</span>,
    value: (c) => c.health,
  },
  {
    csv: (c) => `${c.seats}/${c.paid}`,
    filter: "range",
    id: "seats",
    label: "Seats",
    render: (c) => (
      <span className="flex w-24 items-center gap-2">
        <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
          <span className={cn("absolute inset-y-0 left-0 rounded-full", c.seats >= c.paid ? "bg-warning" : "bg-foreground/60")} style={{ width: `${Math.min(100, (c.seats / Math.max(1, c.paid)) * 100)}%` }} />
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {c.seats}/{c.paid}
        </span>
      </span>
    ),
    type: "number",
    value: (c) => c.seats,
  },
  { filter: "range", format: (v) => euro.format(Number(v)), id: "mrr", label: "Monthly", type: "number", value: (c) => c.mrr },
  {
    filter: "range",
    format: (v) => shortDate(String(v)),
    id: "renews",
    label: "Renews",
    render: (c) => {
      const d = days(c.renews);
      return <span className={cn("tabular-nums", d < 0 || d <= 10 ? "text-destructive" : d <= 30 ? "text-warning-foreground" : "text-muted-foreground")}>{d < 0 ? `${-d} days ago` : d <= 60 ? `in ${d} days` : shortDate(c.renews)}</span>;
    },
    type: "date",
    value: (c) => c.renews,
  },
  { filter: "select", hidden: true, id: "tags", label: "Tags", render: (c) => <span className="text-muted-foreground text-xs">{c.tags.join(", ")}</span>, value: (c) => c.tags },
];

const look: DataViewState = { density: "roomy", filters: {}, group: null, hidden: ["tags"], layout: "table", order: columns.slice(1).map((c) => c.id), sort: [] };
const views: DataViewSavedView[] = [
  { id: "renewing", name: "Renewing by Jan 31", state: { ...look, filters: { renews: { from: null, to: "2027-01-31", type: "range" } }, group: "owner", sort: [{ dir: "asc", id: "renews" }] } },
  { id: "board", name: "Renewal board", state: { ...look, group: "status", layout: "board" } },
  { id: "key", name: "Key accounts", state: { ...look, density: "dense", filters: { tags: { type: "select", values: ["Key account"] } }, hidden: ["health"], sort: [{ dir: "desc", id: "mrr" }] } },
];

function Peek({ company: c }: { company: MemberCompany }) {
  const d = days(c.renews);
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex items-center gap-2">
        <StatusPill tone={STATUS_TONE[c.status]}>{c.status}</StatusPill>
        <span className="text-muted-foreground text-xs">
          {c.plan} · {c.location}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-muted-foreground text-xs">Monthly</dt>
          <dd className="font-semibold text-lg tabular-nums">{euro.format(c.mrr)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Renews</dt>
          <dd className="font-semibold text-lg tabular-nums">{d < 0 ? "Overdue" : d <= 60 ? `${d} days` : shortDate(c.renews)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Seats</dt>
          <dd className="tabular-nums">
            {c.seats} of {c.paid}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Health</dt>
          <dd className={HEALTH_TONE[c.health]}>{c.health}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted-foreground text-xs">Owner</dt>
          <dd className="mt-1 flex items-center gap-1.5">
            <GradientAvatar name={c.owner} size="xs" /> {c.owner}
          </dd>
        </div>
      </dl>
      {c.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {c.tags.map((t) => (
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs" key={t}>
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const renderPeek = (c: MemberCompany) => <Peek company={c} />;

export default function DataViewPreview({ data }: PreviewProps) {
  const [rows, setRows] = React.useState(() => (data === "worst" ? worstMemberCompanies : memberCompanies));
  const [shownFor, setShownFor] = React.useState(data);
  if (shownFor !== data) {
    setShownFor(data);
    setRows(data === "worst" ? worstMemberCompanies : memberCompanies);
  }
  /** Sets a status and hands back how to put the old ones back. */
  const setStatus = (ids: string[], status: CompanyStatus) => {
    const before = new Map(rows.filter((c) => ids.includes(c.id)).map((c) => [c.id, c.status]));
    setRows((all) => all.map((c) => (ids.includes(c.id) ? { ...c, status } : c)));
    return () => setRows((all) => all.map((c) => ({ ...c, status: before.get(c.id) ?? c.status })));
  };
  return (
    <DataView
      bulkActions={[
        { icon: <Repeat2Icon className="size-3.5" />, id: "renew", label: "Start renewal", run: (ids) => setStatus(ids, "Renewing") },
        { icon: <CirclePauseIcon className="size-3.5" />, id: "pause", label: "Pause", run: (ids) => setStatus(ids, "Paused"), tone: "destructive" },
      ]}
      card={["plan", "owner", "mrr"]}
      className="h-[640px] w-full"
      columns={columns}
      defaultSort={[{ dir: "desc", id: "mrr" }]}
      exportName="meridian-members"
      getId={(c) => c.id}
      initialViews={views}
      list={{ meta: ["status", "mrr"], secondary: ["plan", "location", "owner"] }}
      noun={{ one: "member", other: "members" }}
      onMove={(id, column, value) => setRows((all) => all.map((c) => (c.id === id ? ({ ...c, [column]: value } as MemberCompany) : c)))}
      peek={renderPeek}
      quickFilter="status"
      rows={rows}
      summary={(list) => `${euro.format(list.reduce((n, c) => n + c.mrr, 0))} a month`}
    />
  );
}
