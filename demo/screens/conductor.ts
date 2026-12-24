import type { BriefField, ConductorCue, SubAgent } from "@/components/screens/conductor";

/**
 * Meridian Works plans the opening of its third location with an AI
 * conductor and four sub-agents. The script plays up to the channel question.
 */
export const agents: SubAgent[] = [
  { actions: ["Reading 9 coworking opening posts", "Comparing 4 local member surveys", "Summarising what filled desks fastest"], id: "scout", name: "Scout", result: "3 opening patterns from 9 launches", role: "Research", tone: "teal" },
  { actions: ["Splitting €40k across channels", "Checking cost per booked tour", "Drafting the budget table"], id: "ledger", name: "Ledger", result: "Budget table, €62 per booked tour", role: "Budget", tone: "violet" },
  { actions: ["Drafting six headlines", "Writing the founding-member email", "Needs channels to finish"], id: "quill", name: "Quill", result: "6 headlines and the founding-member email", role: "Copy", tone: "orange" },
  { actions: ["Sizing visuals per channel", "Pulling the Ivory and Violet palette", "Exporting the moodboard"], id: "iris", name: "Iris", result: "14 visuals sized for 2 channels", role: "Design", tone: "info" },
];

export const fields: BriefField[] = [
  { key: "project", kind: "text", label: "Project", placeholder: "Untitled opening" },
  { key: "date", kind: "text", label: "Opening date", placeholder: "Empty" },
  { key: "audience", kind: "chips", label: "Audience" },
  { key: "budget", kind: "text", label: "Budget", placeholder: "Empty" },
  { key: "goal", kind: "textarea", label: "Goal", placeholder: "One sentence on why this matters" },
  { key: "metric", kind: "text", label: "Target", placeholder: "Empty" },
  { key: "tone", kind: "text", label: "Voice", placeholder: "Empty" },
  { key: "channels", kind: "chips", label: "Channels" },
];

export const channels = ["Members newsletter", "LinkedIn", "Coworking directories", "Startup meetups", "Partner landlords"];

export const script: ConductorCue[] = [
  { user: "We're opening Meridian Works Canal Yard on March 2. Need an opening plan aimed at startups and remote teams nearby, budget around €40k.", wait: 500 },
  { agent: "On it. I've opened a brief and filled in what you gave me. Scout is reading how other spaces opened, and Ledger is sketching a budget split.", spawned: ["scout", "ledger"], updated: 4, wait: 900 },
  { fill: { audience: ["Early-stage startups", "Remote teams"], budget: "€40,000", date: "Mar 2, 2027", project: "Canal Yard opening" }, wait: 200 },
  { start: ["scout", "ledger"], wait: 300 },
  { user: "Main goal is 120 founding members in the first month. Keep it warm, not salesy.", wait: 4200 },
  { agent: "Got it. Goal, target and voice are in. Quill is drafting headlines in that tone.", spawned: ["quill"], updated: 3, wait: 900 },
  { fill: { goal: "Make Canal Yard the place nearby teams choose before they sign a lease.", metric: "120 founding members in 30 days", tone: "Warm and plain-spoken, no hype" }, wait: 200 },
  { start: ["quill"], wait: 300 },
  { agent: "Scout found that new spaces fill fastest through member referrals and local startup meetups. Which channels should we commit to?", ask: true, wait: 4800 },
];

export const finish: ConductorCue[] = [
  { agent: "Perfect. Channels are set, Iris is sizing visuals for each, and Quill can finish the copy. The brief is complete whenever you are.", spawned: ["iris"], updated: 1, wait: 700 },
  { start: ["iris"], wait: 200 },
];

export const handoffTo = "#canal-yard-opening";
