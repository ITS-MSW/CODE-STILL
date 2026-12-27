"use client";

import { SalesPipeline } from "@/components/screens/sales-pipeline";
import { salesPipeline } from "@/demo/screens/sales-pipeline";

export default function SalesPipelinePreview() {
  return <SalesPipeline {...salesPipeline} className="h-svh w-full rounded-none border-0" />;
}
