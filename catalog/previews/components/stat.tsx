import { NumberTicker } from "@/components/base/number-ticker";
import { Stat, StatHint, StatLabel, StatValue } from "@/components/base/stat";
import type { PreviewProps } from "@/catalog/types";
import { worstNumbers } from "@/demo/worst";
import { sample } from "../sample";

const usd: Intl.NumberFormatOptions = { currency: "USD", style: "currency", maximumFractionDigits: 0 };
const percent: Intl.NumberFormatOptions = { style: "percent" };

export default function StatPreview({ data }: PreviewProps) {
  const owed = sample(data, 186_250, worstNumbers.money);
  return (
    <div className="grid w-full max-w-2xl grid-cols-2 divide-x overflow-hidden rounded-xl border bg-background sm:grid-cols-3">
      <Stat className="p-4">
        <StatLabel>Renewing in 60 days</StatLabel>
        <StatValue>
          <NumberTicker options={usd} value={427_920} />
        </StatValue>
        <StatHint>8 contracts</StatHint>
      </Stat>
      <Stat className="p-4">
        <StatLabel>Owed to you</StatLabel>
        <StatValue>
          <NumberTicker options={usd} value={owed} />
        </StatValue>
        <StatHint tone="negative">$81,120 overdue</StatHint>
      </Stat>
      <Stat className="p-4 max-sm:col-span-2 max-sm:border-t">
        <StatLabel>Desk occupancy</StatLabel>
        <StatValue>
          <NumberTicker options={percent} value={0.86} />
        </StatValue>
        <StatHint tone="positive">+7 pts this week</StatHint>
      </Stat>
    </div>
  );
}
