import { Field, FieldLabel } from "@/components/base/field";
import { Slider, SliderValue } from "@/components/base/slider";

export default function SliderPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Field>
        <Slider defaultValue={25}>
          <div className="flex items-center justify-between">
            <FieldLabel>Win probability</FieldLabel>
            <SliderValue />
          </div>
        </Slider>
      </Field>
      <Field>
        <Slider defaultValue={[240, 480]} max={600} min={100} step={10} thumbs={2}>
          <div className="flex items-center justify-between">
            <FieldLabel>Budget per seat</FieldLabel>
            <SliderValue />
          </div>
        </Slider>
      </Field>
    </div>
  );
}
