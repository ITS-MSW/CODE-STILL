"use client";

import { UploadTray } from "@/components/base/upload-tray";
import type { PreviewProps } from "@/catalog/types";

const demo = [
  { name: "Northwind-master-services-agreement.pdf", size: 2_400_000 },
  { name: "Atlas House floor plan.png", size: 5_800_000 },
  { name: "q3-desk-usage-fail.csv", size: 3_100_000 },
];

const worst = [
  { name: "Signed membership agreement for Bosphorus Systems, private office 4B, revised after legal review (final).pdf", size: 48_000_000 },
  { name: "x", size: 900 },
];

export default function UploadTrayPreview({ data }: PreviewProps) {
  return <UploadTray initialFiles={data === "worst" ? worst : demo} />;
}
