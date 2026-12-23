import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "@/components/base/autocomplete";
import { Field, FieldLabel } from "@/components/base/field";
import { team } from "@/demo/team";

export default function AutocompletePreview() {
  return (
    <Field className="w-72">
      <FieldLabel>Assign to</FieldLabel>
      <Autocomplete>
        <AutocompleteInput placeholder="Type a name…" />
        <AutocompleteContent>
          <AutocompleteEmpty>Nobody by that name.</AutocompleteEmpty>
          <AutocompleteList>
            {team.map((person) => (
              <AutocompleteItem key={person.id} value={person.name}>
                {person.name}
              </AutocompleteItem>
            ))}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
    </Field>
  );
}
