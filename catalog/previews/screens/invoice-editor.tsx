"use client";

import { InvoiceEditor } from "@/components/screens/invoice-editor";
import { invoiceEditor } from "@/demo/screens/invoice-editor";

export default function InvoiceEditorPreview() {
  return <InvoiceEditor {...invoiceEditor} className="h-svh w-full rounded-none border-0" />;
}
