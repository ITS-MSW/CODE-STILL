"use client";

import { PriceList } from "@/components/screens/price-list";
import type { PreviewProps } from "@/catalog/types";
import { priceList, worstPriceList } from "@/demo/screens/price-list";

export default function PriceListPreview({ data }: PreviewProps) {
  return <PriceList {...(data === "worst" ? worstPriceList : priceList)} className="h-svh w-full rounded-none border-0" />;
}
