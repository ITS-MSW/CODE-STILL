"use client";

import { Terminal } from "@/components/blocks/terminal";

const commands: Record<string, string[]> = {
  "bun run migrate": ["Running 0042_desk_holds.sql", "✓ Created table desk_holds (expires_at, desk_id, member_id)", "✓ 1 migration applied in 84 ms"],
  "bun test holds": ["holds.test.ts", "✓ releases a hold after 15 minutes", "✓ keeps one hold per member", "! skipped: hold survives a deploy (needs Redis)", "2 passed, 1 skipped"],
  "git status": ["On branch feat/desk-holds", "Changes not staged for commit:", "  modified:   app/book/page.tsx", "  modified:   lib/bookings.ts"],
  "meridian desks --free --at riverside": ["Riverside · Thursday", "Floor 1   12 free of 48", "Floor 2    3 free of 40", "Roof       8 free of 10"],
};

const history = [
  { command: "git status", output: commands["git status"] },
  { command: "bun run migrate", output: commands["bun run migrate"] },
  { command: "bun test holds", output: commands["bun test holds"] },
];

export default function TerminalPreview() {
  return <Terminal className="w-full max-w-2xl" commands={commands} history={history} prompt="portal %" title="meridian/portal" />;
}
