"use client";

import { NotchBar, NotchBarDemoActions } from "@/components/blocks/notch-bar";

export default function NotchBarPreview() {
  return (
    <NotchBar className="w-full max-w-3xl" user="Lena Fischer" workspace="Meridian · Riverside">
      <NotchBarDemoActions />
    </NotchBar>
  );
}
