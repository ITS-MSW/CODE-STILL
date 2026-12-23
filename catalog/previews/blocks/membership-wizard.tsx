"use client";

import { MembershipWizard } from "@/components/blocks/membership-wizard";
import { PLANS } from "@/demo/members";

export default function MembershipWizardPreview() {
  return (
    <div className="w-full max-w-3xl">
      <MembershipWizard company="Northwind Analytics" plans={PLANS} />
    </div>
  );
}
