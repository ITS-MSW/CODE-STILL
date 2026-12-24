"use client";

import { SearchResults } from "@/components/screens/search-results";
import { searchResults } from "@/demo/screens/search-results";

export default function SearchResultsPreview() {
  return <SearchResults {...searchResults} className="w-full" />;
}
