"use client";

import {
  RadioCard,
  RadioCardAside,
  RadioCardContent,
  RadioCardDescription,
  RadioCardTitle,
} from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import type { PreviewProps } from "@/catalog/types";
import { PLANS } from "@/demo/members";
import { worstNumbers, worstTitle } from "@/demo/worst";
import { sample } from "../sample";

const usd = new Intl.NumberFormat("en-US", { currency: "USD", maximumFractionDigits: 0, style: "currency" });

export default function RadioCardPreview({ data }: PreviewProps) {
  const plans = sample(data, PLANS, [
    { description: worstTitle, name: "Enterprise suite" as const, price: worstNumbers.money },
    ...PLANS.slice(0, 2),
  ]);
  return (
    <RadioGroup aria-label="Plan" className="w-full max-w-md gap-2" defaultValue={plans[1].name}>
      {plans.map((p) => (
        <RadioCard key={p.name} value={p.name}>
          <RadioCardContent>
            <RadioCardTitle>{p.name}</RadioCardTitle>
            <RadioCardDescription>{p.description}</RadioCardDescription>
          </RadioCardContent>
          <RadioCardAside>
            <span className="font-medium tabular-nums">{usd.format(p.price)}</span>
            <span className="text-2xs text-muted-foreground">per seat / mo</span>
          </RadioCardAside>
        </RadioCard>
      ))}
    </RadioGroup>
  );
}
