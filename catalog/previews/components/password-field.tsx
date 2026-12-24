"use client";

import { Field, FieldLabel } from "@/components/base/field";
import { PasswordField } from "@/components/base/password-field";

export default function PasswordFieldPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Set your password</p>
        <p className="text-muted-foreground text-xs">noah@meridian.works · member portal</p>
      </div>
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordField defaultValue="canalyard24" meter />
      </Field>
    </div>
  );
}
