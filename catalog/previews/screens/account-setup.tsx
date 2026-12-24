"use client";

import { AccountSetup } from "@/components/screens/account-setup";
import { accountSetup } from "@/demo/screens/account-setup";

export default function AccountSetupPreview() {
  return <AccountSetup {...accountSetup} className="min-h-svh w-full rounded-none border-0" />;
}
