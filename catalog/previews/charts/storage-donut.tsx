"use client";

import { type StorageCategory, StorageDonutCard } from "@/components/charts/storage-donut";

const categories: StorageCategory[] = [
  { label: "Video", gigabytes: 412, color: "var(--color-status-violet)", swatch: "bg-status-violet" },
  { label: "Photos", gigabytes: 238, color: "var(--color-status-blue)", swatch: "bg-status-blue" },
  { label: "Backups", gigabytes: 154, color: "var(--color-status-teal)", swatch: "bg-status-teal" },
  { label: "Documents", gigabytes: 96, color: "var(--color-status-amber)", swatch: "bg-status-amber" },
  { label: "Other", gigabytes: 41, color: "var(--color-status-gray)", swatch: "bg-status-gray" },
];

export default function BklitPieChartDemo() {
  return <StorageDonutCard capacity={2000} categories={categories} />;
}
