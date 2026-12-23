import { Field, FieldDescription, FieldLabel } from "@/components/base/field";
import { NumberInput } from "@/components/base/number-input";

export default function NumberInputPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field className="flex-row items-center justify-between gap-4 rounded-xl border bg-card px-4 py-3">
        <div className="flex flex-col gap-1">
          <FieldLabel>Seats</FieldLabel>
          <FieldDescription>$9,000 per year</FieldDescription>
        </div>
        <NumberInput className="w-28" defaultValue={25} max={500} min={1} />
      </Field>
      <Field>
        <FieldLabel>Deposit</FieldLabel>
        <NumberInput defaultValue={1200} format={{ currency: "USD", style: "currency" }} min={0} step={0.01} />
      </Field>
    </div>
  );
}
