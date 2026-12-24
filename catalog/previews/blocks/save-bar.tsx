"use client";

import * as React from "react";
import { Field, FieldLabel } from "@/components/base/field";
import { Input } from "@/components/base/input";
import { SaveBar } from "@/components/blocks/save-bar";

const SAVED = { desks: "24", name: "Northwind Analytics" };

export default function SaveBarPreview() {
  const [saved, setSaved] = React.useState(SAVED);
  const [form, setForm] = React.useState(SAVED);
  const changes = (Object.keys(form) as (keyof typeof form)[]).filter((k) => form[k] !== saved[k]).length;
  return (
    <div className="relative flex h-72 w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-5">
      <Field className="flex flex-col gap-1.5">
        <FieldLabel>Member</FieldLabel>
        <Input onChange={(e) => setForm({ ...form, name: e.target.value })} value={form.name} />
      </Field>
      <Field className="flex flex-col gap-1.5">
        <FieldLabel>Desks</FieldLabel>
        <Input inputMode="numeric" onChange={(e) => setForm({ ...form, desks: e.target.value })} value={form.desks} />
      </Field>
      <SaveBar
        changes={changes}
        onDiscard={() => setForm(saved)}
        onSave={async () => {
          await new Promise((r) => setTimeout(r, 600));
          setSaved(form);
        }}
      />
    </div>
  );
}
