"use client";

import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@/components/base/combobox";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import type { PreviewProps } from "@/catalog/types";
import { members } from "@/demo/members";
import { worstCompany } from "@/demo/worst";
import { sample } from "../sample";

interface Option {
  label: string;
  value: string;
}

export default function ComboboxPreview({ data }: PreviewProps) {
  const items: Option[] = sample(
    data,
    members.map((m) => ({ label: m.name, value: m.id })),
    [{ label: worstCompany, value: "w" }, ...members.map((m) => ({ label: m.name, value: m.id }))],
  );
  return (
    <div className="w-72">
      <Combobox items={items}>
        <ComboboxInput aria-label="Customer" placeholder="Choose a customer…" />
        <ComboboxPopup>
          <ComboboxEmpty>No customer matches.</ComboboxEmpty>
          <ComboboxList>
            {(item: Option) => (
              <ComboboxItem key={item.value} value={item}>
                <GradientAvatar name={item.label} shape="square" size="sm" />
                <span className="truncate">{item.label}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxPopup>
      </Combobox>
    </div>
  );
}
