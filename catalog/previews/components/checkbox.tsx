"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxGroup } from "@/components/ui/checkbox-group";
import { Label } from "@/components/ui/label";
import type { PreviewProps } from "@/catalog/types";
import { worstLabel } from "@/demo/worst";
import { sample } from "../sample";

export default function CheckboxPreview({ data }: PreviewProps) {
  const options = sample(
    data,
    ["Summarize the call", "Capture action items", "Assist live"],
    ["Summarize the call", worstLabel, "Assist live during the call and answer questions with account data"],
  );
  return (
    <div className="flex max-w-xs flex-col gap-5">
      <CheckboxGroup aria-label="AI assistant" defaultValue={[options[0], options[1]]}>
        {options.map((o) => (
          <Label className="items-start [overflow-wrap:anywhere]" key={o}>
            <Checkbox className="mt-0.5" value={o} />
            {o}
          </Label>
        ))}
      </CheckboxGroup>
      <Label>
        <Checkbox defaultChecked disabled />
        Charge tax on it
      </Label>
    </div>
  );
}
