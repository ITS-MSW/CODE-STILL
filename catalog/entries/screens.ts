import FrontDeskPreview from "../previews/screens/front-desk";
import TaskPlannerPreview from "../previews/screens/task-planner";
import MemberProfilePreview from "../previews/screens/member-profile";
import AgentRunsPreview from "../previews/screens/agent-runs";
import RoomBoardPreview from "../previews/screens/room-board";
import ReceivablesPreview from "../previews/screens/receivables";
import ContractBuilderPreview from "../previews/screens/contract-builder";
import MemberInboxPreview from "../previews/screens/member-inbox";
import type { Entry } from "../types";

const screen = (n: string) => [`components/screens/${n}.tsx`, `demo/screens/${n}.ts`];

export const screens: Entry[] = [
  { Preview: FrontDeskPreview, aka: ["dashboard", "reception", "today", "front desk"], category: "Dashboards", dependencies: ["motion"], description: "A location's day on one screen. Drag the time marker and everything moves with it: who was in, which rooms were taken, who arrived.", files: screen("front-desk"), layout: "fill", name: "Front Desk", noWorstCase: true, section: "screens", size: "full", slug: "front-desk" },
  { Preview: TaskPlannerPreview, aka: ["tasks", "to-do", "day plan", "time blocking"], category: "Work", dependencies: ["motion"], description: "A to-do list that knows how long a day is. Planned tasks stack into the day by estimate; past the end, it offers to move the least urgent one.", files: screen("task-planner"), layout: "fill", name: "Task Planner", noWorstCase: true, section: "screens", size: "full", slug: "task-planner" },
  { Preview: MemberProfilePreview, aka: ["profile", "account", "customer", "renewal", "crm"], category: "Records", dependencies: ["motion"], description: "A member company built around one question: will they renew? The risk meter is made of the signals under it; point at one to see what to do.", files: screen("member-profile"), layout: "fill", name: "Member Profile", noWorstCase: true, section: "screens", size: "full", slug: "member-profile" },
  { Preview: AgentRunsPreview, aka: ["ai agents", "automation", "human in the loop", "approvals"], category: "AI", dependencies: ["motion"], description: "Your AI agents and the run that needs you. It stops before anything leaves: edit the email in place, see what you changed, then approve.", files: screen("agent-runs"), layout: "fill", name: "Agent Runs", noWorstCase: true, section: "screens", size: "full", slug: "agent-runs" },
  { Preview: RoomBoardPreview, aka: ["bookings", "meeting rooms", "reservations", "room schedule"], category: "Bookings", dependencies: ["motion"], description: "A location's meeting rooms on one board. Drag across a free stretch to book; if the group won't fit, it offers a room that does and is free then.", files: screen("room-board"), layout: "fill", name: "Room Board", noWorstCase: true, section: "screens", size: "full", slug: "room-board" },
  { Preview: ReceivablesPreview, aka: ["invoices", "accounts receivable", "aging", "dunning", "reminders"], category: "Finance", dependencies: ["motion"], description: "What members owe, read by how late it is. Press a stretch of the aging strip to see only those, then send reminders together with a breath you can stop.", files: screen("receivables"), layout: "fill", name: "Receivables", noWorstCase: true, section: "screens", size: "full", slug: "receivables" },
  { Preview: ContractBuilderPreview, aka: ["contracts", "membership", "plan picker", "seats", "billing timeline", "quote"], category: "Finance", dependencies: ["motion"], description: "A membership contract shaped by its billing. Pick the plan, seats and term, then drag the marker to the month the team grows: every invoice after it rises.", files: screen("contract-builder"), layout: "fill", name: "Contract Builder", noWorstCase: true, section: "screens", size: "full", slug: "contract-builder" },
  { Preview: MemberInboxPreview, aka: ["inbox", "requests", "helpdesk", "tickets", "support", "triage"], category: "Work", dependencies: ["motion"], description: "Member requests cleared from the keyboard: J and K move, E marks done, S snoozes, R starts a reply. Each one reports in the Notch with an Undo.", files: screen("member-inbox"), layout: "fill", name: "Member Inbox", noWorstCase: true, section: "screens", size: "full", slug: "member-inbox" },
];
