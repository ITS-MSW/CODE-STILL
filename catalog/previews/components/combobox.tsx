import {
  Combobox,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/base/combobox";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import type { PreviewProps } from "@/catalog/types";
import { members } from "@/demo/members";
import { worstCompany, worstTags } from "@/demo/worst";
import { sample } from "../sample";

const tags = ["Fintech", "Design", "Hardware", "Research", "Healthcare", "Logistics"];

export default function ComboboxPreview({ data }: PreviewProps) {
  const companies = sample(data, members.map((m) => m.name), [worstCompany, ...members.map((m) => m.name)]);
  const tagOptions = sample(data, tags, [...worstTags, ...tags]);
  return (
    <div className="flex w-72 flex-col gap-4">
      <Field>
        <FieldLabel>Customer</FieldLabel>
        <Combobox>
          <ComboboxInput placeholder="Choose a customer…" showClear />
          <ComboboxContent>
            <ComboboxEmpty>No customer matches.</ComboboxEmpty>
            <ComboboxList>
              {companies.map((name) => (
                <ComboboxItem key={name} label={name} value={name}>
                  <GradientAvatar name={name} shape="square" size="xs" />
                  <span className="truncate">{name}</span>
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
      <Field>
        <FieldLabel>Tags</FieldLabel>
        <Combobox defaultValue={[tagOptions[0], tagOptions[1]]} multiple>
          <ComboboxChips placeholder="Add a tag…" />
          <ComboboxContent>
            <ComboboxEmpty>No tag matches.</ComboboxEmpty>
            <ComboboxList>
              {tagOptions.map((tag) => (
                <ComboboxItem key={tag} value={tag}>
                  {tag}
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
    </div>
  );
}
