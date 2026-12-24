"use client";

import { FrontDesk } from "@/components/screens/front-desk";
import { frontDesk } from "@/demo/screens/front-desk";

export default function FrontDeskPreview() {
  return <FrontDesk {...frontDesk} className="w-full" />;
}
