"use client";

import { MailClient } from "@/components/screens/mail-client";
import { mailClient } from "@/demo/screens/mail-client";

export default function MailClientPreview() {
  return <MailClient {...mailClient} className="h-svh w-full rounded-none border-0" initialThreadId="t1" />;
}
