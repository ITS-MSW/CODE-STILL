import type { Metadata } from "next";
import { BoardSketch } from "@/catalog/concepts/board-sketch";
import { toItems } from "@/catalog/concepts/items";

export const metadata: Metadata = { title: "Sketch: the Still Board" };

export default function BoardSketchPage() {
  return <BoardSketch items={toItems()} />;
}
