import type { Metadata } from "next";
import { IndexSketch } from "@/catalog/concepts/index-sketch";
import { toItems } from "@/catalog/concepts/items";

export const metadata: Metadata = { title: "Sketch: the Index" };

export default function IndexSketchPage() {
  return <IndexSketch items={toItems()} />;
}
