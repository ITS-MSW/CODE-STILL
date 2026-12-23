import { Button } from "@/components/base/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/base/dialog";
import { Field, FieldLabel } from "@/components/base/field";
import { Input } from "@/components/base/input";

export default function DialogPreview() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>Rename room</DialogTrigger>
      <DialogContent className="w-[min(24rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>Rename meeting room</DialogTitle>
          <DialogDescription>Members see this name when they book.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue="Atlas 2 · Boardroom" />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button size="sm" variant="ghost" />}>Cancel</DialogClose>
          <DialogClose render={<Button size="sm" />} value="save">
            Save
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
