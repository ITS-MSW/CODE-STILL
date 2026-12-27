"use client";

import { Payments } from "@/components/screens/payments";
import { payments } from "@/demo/screens/payments";

export default function PaymentsPreview() {
  return <Payments {...payments} className="h-svh w-full rounded-none border-0" />;
}
