"use client";

import { GradientAvatar } from "@/components/base/gradient-avatar";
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

const look: DataViewState = { density: "roomy", filters: {}, group: null, hidden: ["tags"], order: columns.slice(1).map((c) => c.id), sort: [] };
const views: DataViewSavedView[] = [
  { id: "renewing", name: "Renewing by Jan 31", state: { ...look, filters: { renews: { from: null, to: "2027-01-31", type: "range" } }, group: "owner", sort: [{ dir: "asc", id: "renews" }] } },
  { id: "key", name: "Key accounts", state: { ...look, density: "dense", filters: { tags: { type: "select", values: ["Key account"] } }, hidden: ["health"], sort: [{ dir: "desc", id: "mrr" }] } },
];

export default function DataViewPreview({ data }: PreviewProps) {
  const rows = data === "worst" ? worstMemberCompanies : memberCompanies;
  return (
    <DataView
      className="h-[640px] w-full"
      columns={columns}
      defaultSort={[{ dir: "desc", id: "mrr" }]}
      getId={(c) => c.id}
      initialViews={views}
      noun={{ one: "member", other: "members" }}
      quickFilter="status"
      rows={rows}
      summary={(list) => `${euro.format(list.reduce((n, c) => n + c.mrr, 0))} a month`}
    />
  );
}
