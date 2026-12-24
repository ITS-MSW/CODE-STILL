"use client";

import { SignaturePad } from "@/components/base/signature-pad";

export default function SignaturePadPreview() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Membership agreement · Fjord Robotics</p>
        <p className="text-muted-foreground text-xs">12 dedicated desks at Riverside, from Jan 1, 2027</p>
      </div>
      <SignaturePad signer="Tomás Lindqvist" />
    </div>
  );
}
