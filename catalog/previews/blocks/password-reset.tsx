"use client";

import { PasswordReset } from "@/components/blocks/password-reset";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function PasswordResetPreview() {
  return <PasswordReset className="w-full max-w-sm" onRequest={() => wait(600)} onSave={() => wait(600)} />;
}
