"use client";

import { PaymentFailed } from "@/components/blocks/payment-failed";

let tries = 0;

export default function PaymentFailedPreview() {
  return (
    <PaymentFailed
      amount="€5,760"
      card="Visa ending 4402, expired 11/26"
      className="w-full max-w-md"
      invoice="INV-2026-1188"
      onPay={async () => {
        await new Promise((r) => setTimeout(r, 900));
        tries++;
        return tries % 2 === 0;
      }}
      onUpdateCard={() => undefined}
      reason="The card on file expired in November, so the bank declined it."
      steps={[
        { date: "Dec 18", state: "done", what: "First try, declined" },
        { date: "Dec 21", state: "done", what: "Second try, declined" },
        { date: "Dec 27", state: "next", what: "Last automatic try" },
        { date: "Jan 3", state: "stop", what: "Badges stop working at Riverside" },
      ]}
    />
  );
}
