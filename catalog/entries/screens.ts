import AdminUsersPreview from "../previews/screens/admin-users";
import AssistantStartPreview from "../previews/screens/assistant-start";
import ConductorPreview from "../previews/screens/conductor";
import IssueTrackerPreview from "../previews/screens/issue-tracker";
import ProfilePreview from "../previews/screens/profile";
import RevenueOverviewPreview from "../previews/screens/revenue-overview";
import RunReplayPreview from "../previews/screens/run-replay";
import type { Entry } from "../types";

const screen = (n: string) => [`components/screens/${n}.tsx`, `demo/screens/${n}.ts`];

export const screens: Entry[] = [
  // Work
  { Preview: IssueTrackerPreview, aka: ["tasks", "tickets", "backlog", "triage"], category: "Work", dependencies: ["motion"], description: "An issue list you drive from the keyboard: J and K to move, S, P, A and L to change fields, X to select, ⌘K for the rest.", files: screen("issue-tracker"), layout: "fill", name: "Issue Tracker", noWorstCase: true, section: "screens", size: "full", slug: "issue-tracker" },
  { Preview: AdminUsersPreview, aka: ["members", "team", "roles", "invite"], category: "Work", dependencies: ["motion"], description: "Team members with roles, status tabs, filters, bulk actions, an activity panel and an invite dialog.", files: screen("admin-users"), layout: "fill", name: "Admin Users", noWorstCase: true, section: "screens", size: "full", slug: "admin-users" },
  // Dashboards
  { Preview: RevenueOverviewPreview, aka: ["revenue", "analytics", "dashboard"], category: "Dashboards", dependencies: ["motion"], description: "Revenue told as a story: one sentence on the period, a chart marked with the moments that moved it, and a breakdown by product.", files: screen("revenue-overview"), layout: "fill", name: "Revenue Overview", noWorstCase: true, section: "screens", size: "full", slug: "revenue-overview" },
  // People
  { Preview: ProfilePreview, aka: ["profile", "community", "feed"], category: "People", dependencies: ["motion"], description: "A member profile on the community feed: posts, replies and media tabs, follow and mute, and a photo viewer.", files: screen("profile"), layout: "fill", name: "Profile", noWorstCase: true, section: "screens", size: "full", slug: "profile" },
  // AI
  { Preview: AssistantStartPreview, aka: ["chat", "assistant", "copilot"], category: "AI", dependencies: ["motion"], description: "An assistant's start screen: projects and chats on the side, connected apps to mention, suggestions and a prompt box with tools.", files: screen("assistant-start"), layout: "fill", name: "Assistant", noWorstCase: true, section: "screens", size: "full", slug: "assistant-start" },
  { Preview: ConductorPreview, aka: ["agents", "orchestrator", "brief"], category: "AI", dependencies: ["motion"], description: "An agent that turns a chat into a brief while sub-agents research, budget, write and design beside it.", files: screen("conductor"), layout: "fill", name: "Conductor", noWorstCase: true, section: "screens", size: "full", slug: "conductor" },
  { Preview: RunReplayPreview, aka: ["agent run", "trace", "approval"], category: "AI", dependencies: ["motion"], description: "An agent run replayed step by step: tool calls with timing and tokens, a retry, results, and an approval before it sends.", files: screen("run-replay"), layout: "fill", name: "Run Replay", noWorstCase: true, section: "screens", size: "full", slug: "run-replay" },
];
