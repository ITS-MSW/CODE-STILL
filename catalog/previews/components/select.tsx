import { Field, FieldLabel } from "@/components/base/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import type { PreviewProps } from "@/catalog/types";
import { PLANS } from "@/demo/members";
import { worstLabel } from "@/demo/worst";
import { sample } from "../sample";

export default function SelectPreview({ data }: PreviewProps) {
  const plans = sample(
    data,
    PLANS.map((p) => ({ label: `${p.name} · $${p.price}/seat`, value: p.name })),
    [...PLANS.map((p) => ({ label: p.name, value: p.name })), { label: worstLabel, value: "long" }],
  );
  return (
    <div className="flex w-64 flex-col gap-4">
      <Field>
        <FieldLabel>Plan</FieldLabel>
        <Select defaultValue={plans[1].value}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {plans.map((plan) => (
              <SelectItem key={plan.value} value={plan.value}>
                {plan.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel>Repeat</FieldLabel>
        <Select defaultValue="weekly">
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="weekly">Every week</SelectItem>
            <SelectItem value="monthly">Every month</SelectItem>
            <SelectItem value="none">Does not repeat</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
