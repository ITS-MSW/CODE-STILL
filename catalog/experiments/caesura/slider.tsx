import { Field, FieldLabel } from "@/components/base/field";
import { Slider, SliderValue } from "@/components/base/slider";

export { Slider, SliderValue };

export function SliderTrialDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Field>
        <Slider defaultValue={0.25} format={{ maximumFractionDigits: 0, style: "percent" }} max={1} step={0.01}>
          <div className="flex items-center justify-between">
            <FieldLabel>Win probability</FieldLabel>
            <SliderValue />
          </div>
        </Slider>
      </Field>
      <Field>
        <Slider
          defaultValue={[240, 480]}
          format={{ currency: "USD", maximumFractionDigits: 0, style: "currency" }}
          max={600}
          min={100}
          step={10}
          thumbs={2}
        >
          <div className="flex items-center justify-between">
            <FieldLabel>Budget per seat</FieldLabel>
            <SliderValue />
          </div>
        </Slider>
      </Field>
    </div>
  );
}
