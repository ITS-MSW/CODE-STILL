"use client";

import { LeadRecord } from "@/components/screens/lead-record";
import { leadRecord } from "@/demo/screens/lead-record";

export default function LeadRecordPreview() {
  return <LeadRecord {...leadRecord} className="min-h-svh w-full rounded-none border-0" />;
}
