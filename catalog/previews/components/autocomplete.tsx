"use client";

import {
  Autocomplete,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
} from "@/components/base/autocomplete";
import { team } from "@/demo/team";

interface Option {
  label: string;
  value: string;
}

const items: Option[] = team.map((p) => ({ label: p.name, value: p.id }));

export default function AutocompletePreview() {
  return (
    <div className="w-72">
      <Autocomplete items={items}>
        <AutocompleteInput aria-label="Assign to" placeholder="Assign to…" />
        <AutocompletePopup>
          <AutocompleteEmpty>Nobody by that name.</AutocompleteEmpty>
          <AutocompleteList>
            {(item: Option) => (
              <AutocompleteItem key={item.value} value={item}>
                {item.label}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompletePopup>
      </Autocomplete>
    </div>
  );
}
