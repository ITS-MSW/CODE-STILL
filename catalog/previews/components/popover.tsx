import { Button } from "@/components/base/button";
import { Field, FieldLabel } from "@/components/base/field";
import { Input } from "@/components/base/input";
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/base/popover";

export default function PopoverPreview() {
  return (
    <Popover>
      <PopoverTrigger render={<Button size="sm" variant="outline" />}>Set seat limit</PopoverTrigger>
      <PopoverContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <PopoverTitle>Seat limit</PopoverTitle>
          <PopoverDescription>Members can’t book more desks than this.</PopoverDescription>
        </div>
        <Field>
          <FieldLabel>Seats</FieldLabel>
          <Input defaultValue="24" inputMode="numeric" />
        </Field>
        <div className="flex justify-end gap-2">
          <PopoverClose render={<Button size="sm" variant="ghost" />}>Cancel</PopoverClose>
          <PopoverClose render={<Button size="sm" />}>Save</PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}
