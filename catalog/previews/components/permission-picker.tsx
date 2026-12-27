"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CalendarIcon, ChevronDownIcon, ReceiptIcon, UsersIcon } from "@/components/base/icons";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import {
  type PermissionArea,
  type PermissionCapability,
  PermissionPicker,
  type PermissionRole,
} from "@/components/base/permission-picker";

const AREAS: PermissionArea[] = [
  { icon: <CalendarIcon />, id: "bookings", label: "Bookings" },
  { icon: <UsersIcon />, id: "members", label: "Members" },
  { icon: <ReceiptIcon />, id: "billing", label: "Billing" },
];

const CAPABILITIES: PermissionCapability[] = [
  { area: "bookings", id: "bookings.view", label: "View bookings" },
  { area: "bookings", id: "bookings.create", label: "Create bookings", requires: ["bookings.view"] },
  { area: "bookings", id: "bookings.cancel", label: "Cancel bookings", requires: ["bookings.view"] },
  { area: "members", id: "members.view", label: "View members" },
  { area: "members", id: "members.edit", label: "Edit members", requires: ["members.view"] },
  { area: "members", id: "members.export", label: "Export members", requires: ["members.view"], sensitive: "Downloads personal data" },
  { area: "billing", id: "billing.view", label: "View invoices" },
  { area: "billing", id: "billing.refund", label: "Refund payments", requires: ["billing.view"], sensitive: "Moves money back to members" },
  { area: "billing", id: "billing.plans", label: "Change plans", requires: ["billing.view", "members.view"], sensitive: "Changes what members pay" },
];

const ROLES: PermissionRole[] = [
  { capabilities: ["bookings.view", "members.view", "billing.view"], id: "viewer", label: "Viewer" },
  { capabilities: ["bookings.view", "bookings.create", "bookings.cancel", "members.view", "members.edit"], id: "desk", label: "Front desk" },
  {
    capabilities: ["bookings.view", "bookings.create", "bookings.cancel", "members.view", "members.edit", "billing.view", "billing.refund"],
    id: "manager",
    label: "Manager",
  },
  { capabilities: CAPABILITIES.map((c) => c.id), id: "admin", label: "Admin" },
];

const LOCATIONS = [
  { label: "Atlas House", value: "atlas" },
  { label: "Riverside", value: "riverside" },
  { label: "Canal Studio", value: "canal" },
];

type Access = { value: string[]; scope: string[] | null };

const PEOPLE: { name: string; title: string; start: Access }[] = [
  { name: "Inès Laurent", start: { scope: ["riverside"], value: ROLES[1].capabilities }, title: "Front desk lead" },
  { name: "Karim Haddad", start: { scope: null, value: ROLES[2].capabilities }, title: "Community manager" },
  { name: "Yuki Tanaka", start: { scope: ["atlas", "canal"], value: ["bookings.view", "bookings.create", "members.view", "billing.view"] }, title: "Events" },
  { name: "Salma Idrissi", start: { scope: null, value: ROLES[3].capabilities }, title: "Operations director" },
];

const START = Object.fromEntries(PEOPLE.map((p) => [p.name, p.start])) as Record<string, Access>;

export default function PermissionPickerPreview() {
  const [person, setPerson] = React.useState(PEOPLE[0].name);
  const [access, setAccess] = React.useState(START);
  const current = PEOPLE.find((p) => p.name === person) ?? PEOPLE[0];
  const update = (patch: Partial<Access>) => setAccess((prev) => ({ ...prev, [person]: { ...prev[person], ...patch } }));

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <Menu>
        <MenuTrigger render={<Button className="w-fit justify-start gap-2 px-1.5" size="lg" variant="ghost" />}>
          <GradientAvatar name={current.name} size="md" />
          <span className="flex flex-col items-start leading-tight">
            <span className="font-medium text-sm">{current.name}</span>
            <span className="text-muted-foreground text-xs">{current.title}</span>
          </span>
          <ChevronDownIcon className="size-3.5 text-muted-foreground" variant="stroke" />
        </MenuTrigger>
        <MenuContent className="w-60">
          <MenuRadioGroup onValueChange={(v) => setPerson(v as string)} value={person}>
            {PEOPLE.map((p) => (
              <MenuRadioItem closeOnSelect key={p.name} value={p.name}>
                <span className="flex w-full items-center gap-2">
                  <GradientAvatar name={p.name} size="sm" />
                  <span className="flex-1 truncate">{p.name}</span>
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <PermissionPicker
        aria-label={`What ${current.name} can do`}
        areas={AREAS}
        baseline={current.start.value}
        capabilities={CAPABILITIES}
        key={person}
        locations={LOCATIONS}
        onScopeChange={(scope) => update({ scope })}
        onValueChange={(value) => update({ value })}
        roles={ROLES}
        scope={access[person].scope}
        value={access[person].value}
      />
    </div>
  );
}
