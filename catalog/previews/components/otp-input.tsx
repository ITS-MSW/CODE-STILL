import { Field, FieldDescription, FieldLabel } from "@/components/base/field";
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/base/otp-input";

export default function OTPInputPreview() {
  return (
    <Field className="items-center">
      <FieldLabel>Door code</FieldLabel>
      <OTPInput maxLength={6}>
        <OTPInputGroup>
          <OTPInputSlot index={0} />
          <OTPInputSlot index={1} />
          <OTPInputSlot index={2} />
        </OTPInputGroup>
        <OTPInputSeparator />
        <OTPInputGroup>
          <OTPInputSlot index={3} />
          <OTPInputSlot index={4} />
          <OTPInputSlot index={5} />
        </OTPInputGroup>
      </OTPInput>
      <FieldDescription>Sent to the member’s phone</FieldDescription>
    </Field>
  );
}
