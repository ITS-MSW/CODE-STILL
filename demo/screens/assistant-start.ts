import {
  CalendarDaysIcon,
  CodeXmlIcon,
  FileSpreadsheetIcon,
  GlobeIcon,
  HardDriveIcon,
  MailIcon,
  NotebookPenIcon,
  PanelsTopLeftIcon,
  ReceiptIcon,
  SquareKanbanIcon,
  TelescopeIcon,
} from "@/components/base/icons";
import type { AssistantApp, AssistantChat, AssistantModel, AssistantProject, AssistantSuggestion, AssistantTool } from "@/components/screens/assistant-start";

/** Meridian Works' in-house assistant, as the operations lead sees it on a Thursday afternoon. */
export const projects: AssistantProject[] = [
  { id: "canal", name: "Canal Yard opening", tone: "orange" },
  { id: "renewals", name: "Q4 renewals", tone: "teal" },
  { id: "events", name: "Members' events", tone: "info" },
];

export const chats: AssistantChat[] = [
  { id: "c1", projectId: "canal", time: "2m", title: "Summarise the tour feedback from this week" },
  { id: "c2", projectId: "renewals", time: "1h", title: "Which team plans end before December?" },
  { id: "c3", projectId: "canal", time: "3h", title: "Draft the founding-member email" },
  { id: "c4", projectId: "events", time: "Yesterday", title: "Catering options for 80 people" },
  { id: "c5", time: "Mon", title: "Rewrite the house rules in a warmer tone" },
  { id: "c6", projectId: "renewals", time: "Sep 28", title: "Compare churn by plan and location" },
];

export const apps: AssistantApp[] = [
  { connected: true, detail: "1,204 threads", icon: MailIcon, id: "mail", name: "Mail", tone: "info" },
  { connected: true, detail: "This week", icon: CalendarDaysIcon, id: "cal", name: "Calendar", tone: "orange" },
  { connected: true, detail: "382 files", icon: HardDriveIcon, id: "drive", name: "Drive", tone: "teal" },
  { connected: true, detail: "64 open issues", icon: SquareKanbanIcon, id: "tracker", name: "Ops tracker", tone: "amber" },
  { connected: false, detail: "Not connected", icon: ReceiptIcon, id: "ledger", name: "Accounting", tone: "success" },
];

export const suggestions: AssistantSuggestion[] = [
  { description: "Threads, meetings and decisions you missed", icon: NotebookPenIcon, id: "s1", prompt: "Catch me up on everything that happened this week across mail and calendar, grouped by location.", title: "Catch me up on this week", tone: "orange" },
  { description: "Cross-check bookings with recent emails", icon: TelescopeIcon, id: "s2", prompt: "Which team plans renewing in Q4 look at risk? Cross-check desk bookings with the latest member emails.", title: "Find renewals at risk", tone: "teal" },
  { description: "Upload a CSV and get a one-page summary", icon: FileSpreadsheetIcon, id: "s3", prompt: "Turn the attached occupancy export into a one-page brief with the three numbers the founders should care about.", title: "Brief from a spreadsheet", tone: "info" },
  { description: "Open a canvas with copy and layout ideas", icon: PanelsTopLeftIcon, id: "s4", prompt: "Sketch three hero sections for the Canal Yard opening page, each with a headline, a subline and a button.", title: "Draft the opening page", tone: "amber" },
];

export const tools: AssistantTool[] = [
  { icon: GlobeIcon, id: "web", label: "Search" },
  { icon: TelescopeIcon, id: "research", label: "Deep research" },
  { icon: CodeXmlIcon, id: "code", label: "Code" },
  { icon: PanelsTopLeftIcon, id: "canvas", label: "Canvas" },
];

export const models: AssistantModel[] = [
  { label: "Standard", value: "standard" },
  { label: "Fast", value: "fast" },
  { label: "Deep thinking", value: "deep" },
];

export const placeholders = [
  "Ask anything, or @mention an app…",
  "Plan my Thursday around the Canal Yard walkthrough",
  "What did members say about the new day pass?",
  "Draft a reply to the Halyard renewal thread",
];

export const answer = [
  "Three things stand out. The Halyard and Brightwater threads both mention the January price change, so I'd treat those as one conversation. The Canal Yard walkthrough moved to Thursday, which leaves one day to finish the founding-member email. And two open tracker issues are about the same Floor 3 door, which is worth a note to the affected members rather than a ticket update.",
  "Should I draft the replies, block time on Thursday, or turn this into a checklist for the team?",
];
