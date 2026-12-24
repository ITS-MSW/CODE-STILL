"use client";

import { Field, FieldLabel } from "@/components/base/field";
import { TagInput } from "@/components/base/tag-input";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function TagInputPreview() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Day passes for Friday’s founders’ breakfast</p>
        <p className="text-muted-foreground text-xs">Atlas House · guests get a pass by email the night before</p>
      </div>
      <Field>
        <FieldLabel>Guests</FieldLabel>
        <TagInput
          aria-label="Guests"
          defaultValue={["amara@lotus.shop", "oliver@quantum-innov", "lucas@vistula.dev"]}
          max={12}
          placeholder="Paste emails, or type one and press Enter"
          validate={(entry) => (EMAIL.test(entry) ? undefined : "Not an email address")}
        />
      </Field>
    </div>
  );
}
