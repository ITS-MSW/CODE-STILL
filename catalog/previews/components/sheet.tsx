"use client";

import { Button } from "@/components/base/button";
import { Field, FieldLabel } from "@/components/base/field";
import { Input } from "@/components/base/input";
import {
  Sheet,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
  SheetTrigger,
} from "@/components/base/sheet";
import { Textarea } from "@/components/base/textarea";

export default function SheetPreview() {
  return (
    <Sheet>
      <SheetTrigger render={<Button size="sm" variant="outline" />}>New product</SheetTrigger>
      <SheetPopup>
        <SheetHeader>
          <SheetTitle>New product</SheetTitle>
          <SheetDescription>Add a plan, add-on or service to sell on quotes.</SheetDescription>
        </SheetHeader>
        <SheetPanel className="grid gap-4">
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input placeholder="e.g. Meeting room credits" />
          </Field>
          <Field>
            <FieldLabel>Price per month</FieldLabel>
            <Input defaultValue="120" inputMode="decimal" />
          </Field>
          <Field>
            <FieldLabel>Description</FieldLabel>
            <Textarea placeholder="Shown under the line on quotes and invoices" />
          </Field>
        </SheetPanel>
        <SheetFooter>
          <SheetClose render={<Button size="sm" variant="ghost" />}>Cancel</SheetClose>
          <SheetClose render={<Button size="sm" />}>Add product</SheetClose>
        </SheetFooter>
      </SheetPopup>
    </Sheet>
  );
}
