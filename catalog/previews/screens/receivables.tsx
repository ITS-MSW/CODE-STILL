"use client";

import { Receivables } from "@/components/screens/receivables";
import { receivables } from "@/demo/screens/receivables";

export default function ReceivablesPreview() {
  return <Receivables {...receivables} className="w-full" />;
}
