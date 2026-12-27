"use client";

import * as React from "react";
import { type ApprovalRequest, ApprovalCard } from "@/components/base/approval-card";
import { BuildingIcon, ReceiptIcon, TagIcon } from "@/components/base/icons";

const VIEWER = "Salma Idrissi";
const HOUR = 3_600_000;

/** Built once on the client so the relative times read from the moment the page opened. */
function makeRequests(now: number): { discount: ApprovalRequest; refund: ApprovalRequest; office: ApprovalRequest } {
  return {
    discount: {
      amount: { of: { currency: "EUR", period: "year", value: 9120 }, unit: "percent", value: 15 },
      chain: [
        { at: new Date(now - 3 * HOUR), id: "karim", name: "Karim Haddad", role: "Community lead", state: "approved" },
        { id: "salma", name: VIEWER, role: "Ops director", state: "current" },
        { id: "finance", name: "Finance", role: "Lena Fischer", state: "waiting", team: true },
      ],
      checks: [
        { detail: "15% asked", id: "cap", label: "Discount over 10%", result: "fail" },
        { detail: "2 in 2026", id: "repeat", label: "Second discount this year", result: "warn" },
        { id: "ontime", label: "Member pays on time", result: "pass" },
        { detail: "3 years", id: "tenure", label: "Member over a year", result: "pass" },
        { id: "seats", label: "Seats not reduced", result: "pass" },
      ],
      icon: TagIcon,
      note: "They have a quote from the space across the canal. 15% keeps all 12 desks.",
      requestedAt: new Date(now - 4 * HOUR),
      requester: "Noah Berger",
      subject: { detail: "Atlas House · 12 desks", name: "Northwind Analytics" },
      title: "Renewal discount",
    },
    office: {
      amount: { currency: "EUR", period: "month", unit: "money", value: 4800 },
      chain: [
        { at: new Date(now - 26 * HOUR), id: "ines", name: "Inès Laurent", role: "Sales", state: "approved" },
        { id: "salma", name: VIEWER, role: "Ops director", state: "current" },
        { id: "finance", name: "Finance", role: "Lena Fischer", state: "waiting", team: true },
      ],
      checks: [
        { id: "credit", label: "Credit check", result: "pass" },
        { id: "deposit", label: "Deposit paid", result: "pass" },
        { id: "term", label: "Term 12 months or more", result: "pass" },
      ],
      icon: BuildingIcon,
      requestedAt: new Date(now - 27 * HOUR),
      requester: "Inès Laurent",
      subject: { detail: "Canal Studio · Office 3B", name: "Fjord Robotics" },
      title: "Private office contract",
    },
    refund: {
      amount: { currency: "EUR", unit: "money", value: 640 },
      chain: [
        { id: "salma", name: VIEWER, role: "Ops director", state: "current" },
        { id: "finance", name: "Finance", role: "Lena Fischer", state: "waiting", team: true },
      ],
      checks: [
        { detail: "€640 of €500", id: "limit", label: "Refund over €500", result: "fail" },
        { id: "within", label: "Asked within 30 days", result: "pass" },
      ],
      icon: ReceiptIcon,
      requestedAt: new Date(now - 50 * 60_000),
      requester: "Yuki Tanaka",
      subject: { detail: "Riverside · Event room", name: "Vistula Software" },
      thread: [
        { at: new Date(now - 40 * 60_000), author: "Karim Haddad", id: "c1", text: "Was the room double-booked or did they cancel?" },
        { at: new Date(now - 32 * 60_000), author: "Yuki Tanaka", id: "c2", text: "Double-booked on our side. They moved the launch to Canal Studio." },
      ],
      title: "Event room refund",
    },
  };
}

// The moment the preview first opened, read once on the client; the server has none.
let opened: number | null = null;
const getOpened = () => (opened ??= Date.now());
const getServerOpened = () => null;
const subscribe = () => () => {};

export default function ApprovalCardPreview() {
  const now = React.useSyncExternalStore(subscribe, getOpened, getServerOpened);
  const requests = React.useMemo(() => (now === null ? null : makeRequests(now)), [now]);
  if (!requests) return <div className="h-96 w-full max-w-md" />;

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ApprovalCard adjust={{ max: 15, min: 0, options: [10, 12] }} request={requests.discount} viewer={VIEWER} />
      <ApprovalCard request={requests.refund} viewer={VIEWER} />
      <ApprovalCard
        decision={{ at: new Date(requests.office.requestedAt.getTime() + 25 * HOUR), by: VIEWER }}
        defaultStatus="approved"
        request={requests.office}
        viewer={VIEWER}
      />
    </div>
  );
}
