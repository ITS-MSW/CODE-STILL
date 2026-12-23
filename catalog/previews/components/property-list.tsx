import { BuildingIcon, CalendarIcon, HashIcon, LayersIcon, MailIcon, UserIcon } from "@/components/base/icons";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { Property, PropertyEmpty, PropertyList } from "@/components/base/property-list";
import { StatusPill } from "@/components/base/status-pill";
import type { PreviewProps } from "@/catalog/types";
import { worstCompany, worstEmail, worstNames } from "@/demo/worst";
import { sample } from "../sample";

export default function PropertyListPreview({ data }: PreviewProps) {
  return (
    <div className="w-full max-w-sm rounded-xl border bg-background p-4">
      <PropertyList>
        <Property icon={<BuildingIcon />} label="Customer">
          <GradientAvatar name="Lotus Commerce" shape="square" size="sm" />
          <span className="truncate">{sample(data, "Lotus Commerce", worstCompany)}</span>
        </Property>
        <Property icon={<HashIcon />} label="Status">
          <StatusPill tone="green">Active</StatusPill>
        </Property>
        <Property icon={<LayersIcon />} label="Plan">
          Private office · 15 seats
        </Property>
        <Property icon={<MailIcon />} label="Billing email">
          {sample(data, "amara@lotus.shop", worstEmail)}
        </Property>
        <Property icon={<UserIcon />} label="Owner">
          <GradientAvatar name={sample(data, "Noah Berger", worstNames[0])} size="sm" />
          <span className="truncate">{sample(data, "Noah Berger", worstNames[0])}</span>
        </Property>
        <Property icon={<CalendarIcon />} label="Next meeting">
          <PropertyEmpty>None booked</PropertyEmpty>
        </Property>
      </PropertyList>
    </div>
  );
}
