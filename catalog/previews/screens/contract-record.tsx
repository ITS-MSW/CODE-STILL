"use client";

import { ContractRecord } from "@/components/screens/contract-record";
import { contractRecord } from "@/demo/screens/contract-record";

export default function ContractRecordPreview() {
  return <ContractRecord {...contractRecord} className="min-h-svh w-full rounded-none border-0" />;
}
