"use client";

import { InviteAccept } from "@/components/blocks/invite-accept";

export default function InviteAcceptPreview() {
  return (
    <InviteAccept
      className="w-full max-w-sm"
      company="Fjord Robotics"
      expiresIn={6}
      inviter="Tomás Lindqvist"
      onAccept={() => new Promise((r) => setTimeout(r, 700))}
      people={["Tomás Lindqvist", "Astrid Berg", "Jonas Eide", "Mei Chen", "Oskar Dahl", "Ingrid Moe", "Lars Holm"]}
      place="Riverside, floor 2"
      jobTitle="Engineer"
      you="Yasmine Alaoui"
    />
  );
}
