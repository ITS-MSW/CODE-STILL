"use client";

import { SignInFlow } from "@/components/blocks/sign-in-flow";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Try noah@meridian.works for a code (240611), or anyone@bosphorus.dev for single sign-on. */
export default function SignInFlowPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <SignInFlow
        destination="Atlas House"
        onSendCode={() => wait(600)}
        onVerify={async (code) => {
          await wait(500);
          return code === "240611";
        }}
        orgs={[
          { domain: "bosphorus.dev", name: "Bosphorus Systems", provider: "Okta" },
          { domain: "synergy.tech", name: "Synergy Tech", provider: "Microsoft Entra" },
        ]}
      />
      <p className="text-center text-2xs text-muted-foreground">Try a bosphorus.dev address, or a typo like gmial.com. The demo code is 240611.</p>
    </div>
  );
}
