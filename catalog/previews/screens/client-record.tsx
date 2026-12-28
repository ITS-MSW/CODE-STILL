"use client";

import { ClientRecord } from "@/components/screens/client-record";
import { clientRecord } from "@/demo/screens/client-record";

export default function ClientRecordPreview() {
  return <ClientRecord {...clientRecord} className="min-h-svh w-full rounded-none border-0" />;
}
