"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/base/field";
import { OTPField, OTPFieldInput } from "@/components/base/otp-field";

const SLOTS = ["a", "b", "c", "d", "e", "f"];

export default function OTPFieldPreview() {
  return (
    <Field className="items-center">
      <FieldLabel>Door code</FieldLabel>
      <OTPField length={SLOTS.length}>
        {SLOTS.map((key, i) => (
          <OTPFieldInput aria-label={i === 0 ? undefined : `Digit ${i + 1} of ${SLOTS.length}`} key={key} />
        ))}
      </OTPField>
      <FieldDescription>Sent to the member’s phone</FieldDescription>
    </Field>
  );
}
