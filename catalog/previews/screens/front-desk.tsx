"use client";

import { FrontDesk } from "@/components/screens/front-desk";
import { frontDesk } from "@/demo/screens/front-desk";

export default function FrontDeskPreview() {
  return <FrontDesk {...frontDesk} className="min-h-svh w-full rounded-none border-0" />;
}
