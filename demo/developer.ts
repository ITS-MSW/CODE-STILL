/**
 * Meridian's own engineering: the member portal repo, its door-sync
 * service and its deploys. Fixed values so renders match.
 */

export interface Commit {
  sha: string;
  message: string;
  author: string;
  when: string;
  /** Column in the graph: 0 is main. */
  lane: number;
  parents: string[];
  branch?: string;
  pr?: number;
}

/** Newest first. */
export const commits: Commit[] = [
  { author: "Yuki Tanaka", branch: "main", lane: 0, message: "Merge #488: hold a desk for 15 minutes at checkout", parents: ["c8e21a", "f41b07"], pr: 488, sha: "a93f0d", when: "12 min ago" },
  { author: "Yuki Tanaka", lane: 1, message: "Release the hold when the tab closes", parents: ["e07c3b"], sha: "f41b07", when: "40 min ago" },
  { author: "Karim Haddad", branch: "fix/door-sync-retry", lane: 2, message: "Back off when the door controller is busy", parents: ["b55d19"], sha: "7d2c90", when: "1 h ago" },
  { author: "Lena Fischer", lane: 0, message: "Bump the booking API to 2.14", parents: ["d6a4e8"], sha: "c8e21a", when: "2 h ago" },
  { author: "Yuki Tanaka", branch: "feat/desk-holds", lane: 1, message: "Show the hold countdown on the desk card", parents: ["9be5f2"], sha: "e07c3b", when: "3 h ago" },
  { author: "Karim Haddad", lane: 2, message: "Log every unlock with the badge id", parents: ["d6a4e8"], sha: "b55d19", when: "4 h ago" },
  { author: "Yuki Tanaka", lane: 1, message: "Add a holds table with an expiry", parents: ["d6a4e8"], sha: "9be5f2", when: "Yesterday" },
  { author: "Noah Berger", lane: 0, message: "Merge #481: Canal Yard opening hours", parents: ["0f93aa", "5c71de"], pr: 481, sha: "d6a4e8", when: "Yesterday" },
  { author: "Inès Laurent", lane: 1, message: "Canal Yard closes at 20:00 on Fridays", parents: ["0f93aa"], sha: "5c71de", when: "2 days ago" },
  { author: "Lena Fischer", lane: 0, message: "Invoice PDFs show the VAT number", parents: [], sha: "0f93aa", when: "3 days ago" },
];

export type Level = "debug" | "info" | "warn" | "error";
export interface LogLine {
  id: number;
  at: string;
  level: Level;
  text: string;
}

const doors = ["Atlas House · main", "Atlas House · floor 3", "Riverside · lobby", "Canal Yard · loading bay", "Riverside · roof"];
const people = ["badge 40812", "badge 33019", "badge 51177", "badge 20844", "badge 49631"];

/** The door-sync service's log, generated per line number. */
export function logLine(n: number): LogLine {
  const r = (Math.sin(n * 12.9898) * 43_758.5453) % 1;
  const k = Math.abs(r);
  const door = doors[n % doors.length];
  const s = 9 * 3600 + 14 * 60 + n * 3;
  const at = `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  if (n % 37 === 11) return { at, id: n, level: "error", text: `${door}: controller did not answer after 3 tries, falling back to key access` };
  if (k > 0.9) return { at, id: n, level: "warn", text: `${door}: unlock took ${Math.round(800 + k * 900)} ms` };
  if (k < 0.12) return { at, id: n, level: "debug", text: `heartbeat ok · ${Math.round(k * 400)} ms · queue ${Math.round(k * 30)}` };
  return { at, id: n, level: "info", text: `${door}: unlocked for ${people[n % people.length]}` };
}

export interface TreeNode {
  name: string;
  children?: TreeNode[];
  /** Change in the current branch. */
  change?: "added" | "modified" | "deleted";
}

export const portalTree: TreeNode[] = [
  {
    children: [
      {
        children: [
          { change: "modified", name: "page.tsx" },
          { change: "added", name: "hold-countdown.tsx" },
          { name: "desk-card.tsx" },
        ],
        name: "book",
      },
      { children: [{ name: "page.tsx" }, { name: "invoice-pdf.tsx" }], name: "billing" },
      { children: [{ name: "page.tsx" }, { name: "opening-hours.tsx" }], name: "locations" },
      { name: "layout.tsx" },
    ],
    name: "app",
  },
  {
    children: [
      { change: "added", name: "holds.ts" },
      { change: "modified", name: "bookings.ts" },
      { name: "doors.ts" },
      { change: "deleted", name: "legacy-locks.ts" },
    ],
    name: "lib",
  },
  {
    children: [{ change: "added", name: "0042_desk_holds.sql" }, { name: "0041_canal_yard_hours.sql" }],
    name: "migrations",
  },
  { name: "package.json" },
  { change: "modified", name: "README.md" },
];
