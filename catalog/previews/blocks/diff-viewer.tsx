"use client";

import { DiffViewer } from "@/components/blocks/diff-viewer";

const files = [
  {
    lines: [
      "@@ -12,9 +12,11 @@ export function invoiceTotal(lines: Line[], seats: number) {",
      "   const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);",
      "-  const discount = seats > 50 ? 0.1 : 0;",
      "-  return subtotal * (1 - discount);",
      "+  const discount = seats > 100 ? 0.15 : seats > 50 ? 0.1 : 0;",
      "+  const total = subtotal * (1 - discount);",
      "+  return Math.round(total * 100) / 100;",
      " }",
      " ",
      " export function dueDate(issued: Date) {",
    ],
    path: "lib/billing/invoice.ts",
  },
  {
    lines: [
      "@@ -4,6 +4,7 @@ import { invoiceTotal } from \"./invoice\";",
      " describe(\"invoiceTotal\", () => {",
      "   it(\"gives 10% off over 50 seats\", () => {",
      "     expect(invoiceTotal(lines, 60)).toBe(1080);",
      "   });",
      "+  it(\"gives 15% off over 100 seats\", () => expect(invoiceTotal(lines, 120)).toBe(1020));",
      " });",
    ],
    path: "lib/billing/invoice.test.ts",
  },
];

export default function DiffViewerPreview() {
  return (
    <div className="w-full max-w-3xl">
      <DiffViewer files={files} />
    </div>
  );
}
