import { AtSignIcon, SearchIcon } from "@/components/base/icons";
import { Input, InputClear, InputGroup, InputGroupText } from "@/components/base/input";
import { Kbd, KbdGroup } from "@/components/base/kbd";
import { Textarea } from "@/components/base/textarea";
import type { PreviewProps } from "@/catalog/types";
import { worstEmail } from "@/demo/worst";
import { sample } from "../sample";

export default function InputPreview({ data }: PreviewProps) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <InputGroup>
        <SearchIcon />
        <Input aria-label="Search members" placeholder="Search members…" />
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>F</Kbd>
        </KbdGroup>
      </InputGroup>
      <InputGroup>
        <Input aria-label="Company name" defaultValue={sample(data, "Northwind Analytics", "")} placeholder="e.g. Northwind Analytics" />
        <InputClear />
      </InputGroup>
      <InputGroup>
        <AtSignIcon />
        <Input aria-label="Email" defaultValue={sample(data, "veronica@northwind.io", worstEmail)} />
      </InputGroup>
      <InputGroup>
        <InputGroupText>https://</InputGroupText>
        <Input aria-label="Website" placeholder="northwind.io" />
      </InputGroup>
      <Input aria-label="Disabled" disabled placeholder="Disabled" />
      <Textarea aria-label="Agenda" autoResize placeholder="What do you want to cover?" />
    </div>
  );
}
