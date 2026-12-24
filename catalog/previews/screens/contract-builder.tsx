"use client";

import { ContractBuilder } from "@/components/screens/contract-builder";
import { contractBuilder } from "@/demo/screens/contract-builder";

export default function ContractBuilderPreview() {
  return <ContractBuilder {...contractBuilder} className="min-h-svh w-full rounded-none border-0" />;
}
