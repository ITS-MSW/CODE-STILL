"use client";

import { IncidentBanner } from "@/components/blocks/incident-banner";

export default function IncidentBannerPreview() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <IncidentBanner
        affected={["Atlas House", "Riverside"]}
        minutesAgo={34}
        title="Badge readers are slow to unlock"
        updates={[
          { at: "10:52", text: "A fix is rolling out to Riverside first. Doors open within 2 seconds again there." },
          { at: "10:31", text: "We found the cause: the door controller is overloaded after this morning's update." },
          { at: "10:18", text: "Members report doors taking up to 10 seconds to open. Front desks are letting people in." },
        ]}
      />
      <p className="text-center text-2xs text-muted-foreground">Close the banner and it waits in a pill, clock still running</p>
    </div>
  );
}
