"use client";

import { useEffect, useRef, useState } from "react";
import { Waitlist, type WaitlistReferral } from "@/components/blocks/waitlist";

const FRIENDS: WaitlistReferral[] = [
  { id: "r1", name: "Noor Haddad", tone: "bg-status-blue/15 text-status-blue dark:text-status-blue" },
  { id: "r2", name: "Felix Brandt", tone: "bg-status-red/15 text-status-red dark:text-status-red" },
  { id: "r3", name: "Aiko Tanaka", tone: "bg-status-amber/15 text-status-amber dark:text-status-amber" },
];

export default function WaitlistDemo() {
  const [referrals, setReferrals] = useState<WaitlistReferral[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <div className="px-4 py-12 sm:px-8 sm:py-16">
      <Waitlist
        defaultEmail="sam@northpaw.studio"
        onJoin={async () => {
          await new Promise((r) => setTimeout(r, 900));
          FRIENDS.forEach((f, i) => {
            timers.current.push(setTimeout(() => setReferrals((list) => [...list, f]), 3000 + i * 2800));
          });
          return { position: 2481, total: 6213, link: "parcel.so/r/sam-k4f9" };
        }}
        referrals={referrals}
        spotsPerReferral={250}
      />
    </div>
  );
}
