"use client";

import * as React from "react";
import { Highlight } from "@/components/base/highlight";
import { Input, InputGroup } from "@/components/base/input";
import { SearchIcon } from "@/components/base/icons";
import type { PreviewProps } from "@/catalog/types";
import { worstCompany } from "@/demo/worst";
import { sample } from "../sample";

const rows = ["Halcyon Studio", "Saffron Foods", "Oakline Studio", "Vistula Software", "Canal Studio Annex"];

export default function HighlightPreview({ data }: PreviewProps) {
  const [query, setQuery] = React.useState(data === "worst" ? "in" : "studio");
  const list = sample(data, rows, [worstCompany, ...rows]);
  const q = query.trim().toLowerCase();
  const shown = list.filter((r) => !q || r.toLowerCase().includes(q));
  return (
    <div className="flex w-72 flex-col gap-2">
      <InputGroup>
        <SearchIcon />
        <Input aria-label="Search" onChange={(e) => setQuery(e.target.value)} placeholder="Search" value={query} />
      </InputGroup>
      <ul className="flex flex-col divide-y rounded-xl border bg-background text-sm">
        {shown.map((r) => (
          <li className="truncate px-3 py-2" key={r}>
            <Highlight query={query} text={r} />
          </li>
        ))}
        {shown.length === 0 && <li className="px-3 py-4 text-center text-muted-foreground">No match</li>}
      </ul>
    </div>
  );
}
