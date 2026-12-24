"use client";

import { EnvEditor } from "@/components/blocks/env-editor";

export default function EnvEditorPreview() {
  return (
    <EnvEditor
      className="w-full max-w-3xl"
      defaultValue={[
        { in: ["Development", "Preview", "Production"], key: "NEXT_PUBLIC_SITE_URL", secret: false, value: "https://portal.meridian.works" },
        { in: ["Development", "Preview", "Production"], key: "DATABASE_URL", secret: true, value: "postgres://portal:demo@db.internal:5432/portal" },
        { in: ["Development", "Preview"], key: "DOOR_SYNC_TOKEN", secret: true, value: "demo_door_sync_7f3a9c" },
        { in: ["Production"], key: "STRIPE_SECRET_KEY", secret: true, value: "sk_demo_meridian_only" },
        { in: ["Development"], key: "HOLD_MINUTES", secret: false, value: "15" },
      ]}
    />
  );
}
