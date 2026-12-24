"use client";

import { RequestAccess } from "@/components/blocks/request-access";

export default function RequestAccessPreview() {
  return (
    <RequestAccess
      approvers={[
        { answers: "a day", away: "Away until Jan 5", name: "Salma Idrissi", role: "Head of Operations" },
        { answers: "about 2 hours", name: "Lena Fischer", role: "Riverside manager" },
        { answers: "about 5 hours", name: "Karim Haddad", role: "Facilities" },
      ]}
      className="w-full max-w-md"
      item="the Riverside floor plan"
      onRequest={() => new Promise((r) => setTimeout(r, 600))}
    />
  );
}
