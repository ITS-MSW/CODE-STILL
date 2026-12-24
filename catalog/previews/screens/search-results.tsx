"use client";

import { SearchResults } from "@/components/screens/search-results";
import { searchResults } from "@/demo/screens/search-results";

export default function SearchResultsPreview() {
  return <SearchResults {...searchResults} className="h-svh w-full rounded-none border-0" />;
}
