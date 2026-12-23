"use client";

import { Button } from "@/components/base/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/components/base/dialog";
import { Field, FieldLabel } from "@/components/base/field";
import { Input } from "@/components/base/input";

export default function DialogPreview() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>Rename room</DialogTrigger>
      <DialogPopup className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Rename meeting room</DialogTitle>
          <DialogDescription>Members see this name when they book.</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue="Atlas 2 · Boardroom" />
          </Field>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button size="sm" variant="ghost" />}>Cancel</DialogClose>
          <DialogClose render={<Button size="sm" />}>Save</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
