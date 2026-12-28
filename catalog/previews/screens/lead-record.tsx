"use client";

import { LeadRecord } from "@/components/screens/lead-record";
import { leadRecord } from "@/demo/screens/lead-record";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function LeadRecordPreview() {
  return (
    <LeadRecord
      {...leadRecord}
      className="min-h-svh w-full rounded-none border-0"
      onConvert={() => wait(700)}
      onEmail={() => {}}
      onNewQuote={() => {}}
      onOpenClient={() => {}}
      onOpenQuote={() => {}}
    />
  );
}
