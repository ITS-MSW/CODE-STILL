"use client";

import { Auth } from "@/components/screens/auth";
import { auth } from "@/demo/screens/auth";

export default function AuthPreview() {
  return <Auth {...auth} className="min-h-svh w-full rounded-none border-0" />;
}
