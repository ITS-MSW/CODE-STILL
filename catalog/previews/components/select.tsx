"use client";

import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/base/select";
import type { PreviewProps } from "@/catalog/types";
import { PLANS } from "@/demo/members";
import { worstLabel } from "@/demo/worst";
import { sample } from "../sample";

export default function SelectPreview({ data }: PreviewProps) {
  const items = sample(
    data,
    PLANS.map((p) => ({ label: `${p.name} · $${p.price}/seat`, value: p.name })),
    [...PLANS.map((p) => ({ label: p.name, value: p.name })), { label: worstLabel, value: "long" }],
  );
  return (
    <div className="flex w-64 flex-col gap-3">
      <Select defaultValue={items[1].value} items={items}>
        <SelectTrigger aria-label="Plan">
          <SelectValue />
        </SelectTrigger>
        <SelectPopup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
      <Select defaultValue="weekly" items={[
        { label: "Every week", value: "weekly" },
        { label: "Every month", value: "monthly" },
        { label: "Does not repeat", value: "none" },
      ]}>
        <SelectTrigger aria-label="Repeat" size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectPopup>
          <SelectItem value="weekly">Every week</SelectItem>
          <SelectItem value="monthly">Every month</SelectItem>
          <SelectItem value="none">Does not repeat</SelectItem>
        </SelectPopup>
      </Select>
    </div>
  );
}
