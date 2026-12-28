"use client";

import { InvoiceList } from "@/components/blocks/invoice-list";
import type { PreviewProps } from "@/catalog/types";
import { invoiceListItems, invoiceListNow, invoiceListTrends, worstInvoiceListItems } from "@/demo/invoice-list";

export default function InvoiceListPreview({ data }: PreviewProps) {
  return (
    <InvoiceList
      className="h-[760px] w-full"
      currency="EUR"
      invoices={data === "worst" ? worstInvoiceListItems : invoiceListItems}
      now={invoiceListNow}
      onNew={() => undefined}
      trends={invoiceListTrends}
    />
  );
}
