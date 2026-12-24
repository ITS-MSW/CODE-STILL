"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/base/field";
import { type Country, PhoneField } from "@/components/base/phone-field";

const countries: Country[] = [
  { code: "FR", dial: "33", groups: [1, 2, 2, 2, 2], name: "France" },
  { code: "GB", dial: "44", groups: [4, 6], name: "United Kingdom" },
  { code: "DE", dial: "49", groups: [3, 8], name: "Germany" },
  { code: "ES", dial: "34", groups: [3, 3, 3], name: "Spain" },
  { code: "PT", dial: "351", groups: [3, 3, 3], name: "Portugal" },
  { code: "NL", dial: "31", groups: [1, 8], name: "Netherlands" },
  { code: "MA", dial: "212", groups: [3, 2, 2, 2], name: "Morocco" },
  { code: "US", dial: "1", groups: [3, 3, 4], name: "United States" },
];

export default function PhoneFieldPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Front desk contact</p>
        <p className="text-muted-foreground text-xs">We text members when a parcel arrives</p>
      </div>
      <Field>
        <FieldLabel>Mobile</FieldLabel>
        <PhoneField countries={countries} defaultCountry="PT" />
        <FieldDescription>Type +44 or +212 to see the country follow</FieldDescription>
      </Field>
    </div>
  );
}
