import type { Metadata } from "next";
import { DeskSketch } from "@/catalog/concepts/desk-sketch";

export const metadata: Metadata = { title: "Sketch: the Working Desk" };

export default function DeskSketchPage() {
  return <DeskSketch />;
}
