"use client";

import * as React from "react";
import { type InvoiceListItem, InvoiceList } from "@/components/blocks/invoice-list";
import type { PreviewProps } from "@/catalog/types";
import { invoiceListItems, invoiceListNow, invoiceListTrends, worstInvoiceListItems } from "@/demo/invoice-list";

const NOW = invoiceListNow;
const TODAY = NOW.slice(0, 10);

export default function InvoiceListPreview({ data }: PreviewProps) {
  const start = data === "worst" ? worstInvoiceListItems : invoiceListItems;
  const [rows, setRows] = React.useState<InvoiceListItem[]>(start);
  const [shownFor, setShownFor] = React.useState(data);
  const [unpaid, setUnpaid] = React.useState<Record<string, InvoiceListItem>>({});
  if (shownFor !== data) {
    setShownFor(data);
    setRows(start);
  }
  const edit = (ids: string[], fn: (i: InvoiceListItem) => InvoiceListItem) => setRows((all) => all.map((i) => (ids.includes(i.id) ? fn(i) : i)));

  return (
    <InvoiceList
      className="h-[760px] w-full"
      currency="EUR"
      invoices={rows}
      now={NOW}
      onDelete={(id) => setRows((all) => all.filter((i) => i.id !== id))}
      onDownload={() => undefined}
      onDuplicate={(id) =>
        setRows((all) => {
          const from = all.find((i) => i.id === id);
          if (!from) return all;
          const copy: InvoiceListItem = { ...from, activity: { at: NOW, what: "created" }, due: null, id: `${id}-copy-${all.length}`, issued: null, number: "", paidOn: undefined, reminders: undefined, sendAt: undefined, status: "draft" };
          return [copy, ...all];
        })
      }
      onMarkPaid={(ids) => {
        setUnpaid((was) => ({ ...was, ...Object.fromEntries(rows.filter((i) => ids.includes(i.id)).map((i) => [i.id, i])) }));
        edit(ids, (i) => ({ ...i, activity: { at: NOW, what: "paid" }, paidOn: TODAY, status: "paid" }));
      }}
      onMarkUnpaid={(ids) => edit(ids, (i) => unpaid[i.id] ?? i)}
      onNew={() => undefined}
      onRemind={(ids) => edit(ids, (i) => ({ ...i, activity: { at: NOW, what: "reminded" }, reminders: (i.reminders ?? 0) + 1 }))}
      onRestore={(invoice) => setRows((all) => [invoice, ...all])}
      onVoid={(id) => edit([id], (i) => ({ ...i, activity: { at: NOW, what: "voided" }, status: "void" }))}
      title="Invoices"
      trends={invoiceListTrends}
    />
  );
}
