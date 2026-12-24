"use client";

import { QuoteComposer } from "@/components/screens/quote-composer";
import { quoteComposer } from "@/demo/screens/quote-composer";

export default function QuoteComposerPreview() {
  return <QuoteComposer {...quoteComposer} className="min-h-svh w-full rounded-none border-0" />;
}
