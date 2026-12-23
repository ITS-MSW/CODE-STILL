import { AtSignIcon, SearchIcon } from "lucide-react";
import { Input } from "@/components/base/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/base/input-group";
import { Kbd, KbdGroup } from "@/components/base/kbd";
import { Textarea } from "@/components/base/textarea";
import type { PreviewProps } from "@/catalog/types";
import { worstEmail } from "@/demo/worst";
import { sample } from "../sample";

export default function InputPreview({ data }: PreviewProps) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput aria-label="Search members" placeholder="Search members…" />
        <InputGroupAddon align="inline-end">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>F</Kbd>
          </KbdGroup>
        </InputGroupAddon>
      </InputGroup>
      <Input aria-label="Company name" defaultValue={sample(data, "Northwind Analytics", "")} placeholder="e.g. Northwind Analytics" />
      <InputGroup>
        <InputGroupAddon>
          <AtSignIcon />
        </InputGroupAddon>
        <InputGroupInput aria-label="Email" defaultValue={sample(data, "veronica@northwind.io", worstEmail)} />
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Website" placeholder="northwind.io" />
      </InputGroup>
      <Textarea aria-label="Agenda" placeholder="What do you want to cover?" />
    </div>
  );
}
