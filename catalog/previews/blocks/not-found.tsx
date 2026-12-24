"use client";

import { NotFound } from "@/components/blocks/not-found";

const pages = [
  { path: "/locations", title: "All locations" },
  { path: "/locations/canal-yard", title: "Canal Yard" },
  { path: "/locations/canal-yard/rooms", title: "Canal Yard · rooms" },
  { path: "/locations/riverside", title: "Riverside" },
  { path: "/locations/riverside/rooms", title: "Riverside · rooms" },
  { path: "/locations/atlas-house", title: "Atlas House" },
  { path: "/billing/invoices", title: "Invoices" },
];

export default function NotFoundPreview() {
  return <NotFound className="w-full max-w-lg" pages={pages} path="/locations/canal-yrad/rooms" />;
}
