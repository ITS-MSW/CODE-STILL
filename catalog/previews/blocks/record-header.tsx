"use client";

import { RecordHeader } from "@/components/blocks/record-header";
import type { PreviewProps } from "@/catalog/types";
import { worstCompany } from "@/demo/worst";
import { sample } from "../sample";

export default function RecordHeaderPreview({ data }: PreviewProps) {
  return (
    <div className="w-full max-w-4xl">
      <RecordHeader
        name={sample(data, "Northwind Analytics", worstCompany)}
        stage="Proposal"
        stages={["New", "Qualified", "Proposal", "Negotiation", "Won"]}
        status={{ label: "Renewing", tone: "orange" }}
        subtitle="Private office · 24 seats · Atlas House, Casablanca"
        tabs={[{ label: "Overview" }, { count: 2, label: "Quotes" }, { count: 6, label: "Invoices" }, { count: 14, label: "Emails" }, { label: "Activity" }]}
        tags={["B2B", "Analytics", "Enterprise"]}
      />
    </div>
  );
}
