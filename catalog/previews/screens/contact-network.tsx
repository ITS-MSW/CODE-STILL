"use client";

import { ContactNetwork } from "@/components/screens/contact-network";
import { contactNetwork } from "@/demo/screens/contact-network";

export default function ContactNetworkPreview() {
  return <ContactNetwork {...contactNetwork} className="h-svh w-full rounded-none border-0" />;
}
