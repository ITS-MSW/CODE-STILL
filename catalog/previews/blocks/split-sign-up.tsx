"use client";

import { SplitSignUp } from "@/components/blocks/split-sign-up";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function SplitSignUpDemo() {
  return (
    <div className="px-4 py-10 sm:px-8 sm:py-14">
      <SplitSignUp
        checkEmail={async (email) => {
          await wait(700);
          return email.toLowerCase() === "ada@harborline.co";
        }}
        onSubmit={() => wait(1100)}
        quotes={[
          {
            quote: "We moved bookings, waitlists and reminders into Tidewell in an afternoon. No-shows dropped by a third in the first month.",
            name: "Priya Raman",
            role: "Owner, Saltgrass Kitchen",
            tone: "bg-status-amber/15 text-status-amber dark:text-status-amber",
          },
          {
            quote: "Our hosts stopped juggling three tabs. The floor plan view alone paid for the year.",
            name: "Tomás Ferreira",
            role: "GM, Little Harbour",
            tone: "bg-status-blue/15 text-status-blue dark:text-status-blue",
          },
          {
            quote: "Setup took twenty minutes and the weekly report is the first email I open on Mondays.",
            name: "Hana Okafor",
            role: "Operations, Driftwood Group",
            tone: "bg-status-green/15 text-status-green dark:text-status-green",
          },
        ]}
      />
    </div>
  );
}
