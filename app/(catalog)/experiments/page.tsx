import type { Metadata } from "next";
import { Experiments } from "@/catalog/site/experiments";

export const metadata: Metadata = { title: "Experiments · CODE-STILL" };

export default function ExperimentsPage() {
  return <Experiments />;
}
