import ActivityFeedPreview from "../previews/blocks/activity-feed";
import InboxListPreview from "../previews/blocks/inbox-list";
import KanbanBoardPreview from "../previews/blocks/kanban-board";
import KpiStripPreview from "../previews/blocks/kpi-strip";
import MembersTablePreview from "../previews/blocks/members-table";
import MembershipWizardPreview from "../previews/blocks/membership-wizard";
import RecordHeaderPreview from "../previews/blocks/record-header";
import RevenueCardPreview from "../previews/blocks/revenue-card";
import DiffViewerPreview from "../previews/blocks/diff-viewer";
import ErrorPagePreview from "../previews/blocks/error-page";
import BranchGraphPreview from "../previews/blocks/branch-graph";
import LogStreamPreview from "../previews/blocks/log-stream";
import TerminalPreview from "../previews/blocks/terminal";
import FileTreePreview from "../previews/blocks/file-tree";
import CodeBlockPreview from "../previews/blocks/code-block";
import DeployPipelinePreview from "../previews/blocks/deploy-pipeline";
import WebhookInspectorPreview from "../previews/blocks/webhook-inspector";
import EnvEditorPreview from "../previews/blocks/env-editor";
import SignInFlowPreview from "../previews/blocks/sign-in-flow";
import InviteAcceptPreview from "../previews/blocks/invite-accept";
import PasswordResetPreview from "../previews/blocks/password-reset";
import NotFoundPreview from "../previews/blocks/not-found";
import OfflineQueuePreview from "../previews/blocks/offline-queue";
import LimitReachedPreview from "../previews/blocks/limit-reached";
import NoResultsPreview from "../previews/blocks/no-results";
import PaymentFailedPreview from "../previews/blocks/payment-failed";
import IncidentBannerPreview from "../previews/blocks/incident-banner";
import RequestAccessPreview from "../previews/blocks/request-access";
import StatusPagePreview from "../previews/blocks/status-page";
import NotchBarPreview from "../previews/blocks/notch-bar";
import SaveBarPreview from "../previews/blocks/save-bar";
import ChatComposerPreview from "../previews/blocks/chat-composer";
import SelectionBarPreview from "../previews/blocks/selection-bar";
import NotificationCenterPreview from "../previews/blocks/notification-center";
import ShortcutSheetPreview from "../previews/blocks/shortcut-sheet";
import DataViewPreview from "../previews/blocks/data-view";
import StepDialogPreview from "../previews/blocks/step-dialog";
import ClientWizardPreview from "../previews/blocks/client-wizard";
import InvoiceListPreview from "../previews/blocks/invoice-list";
import LeadWizardPreview from "../previews/blocks/lead-wizard";
import MeetingWizardPreview from "../previews/blocks/meeting-wizard";
import WorkflowWizardPreview from "../previews/blocks/workflow-wizard";
import SidebarEditorPreview from "../previews/blocks/sidebar-editor";
import AgentComposerPreview from "../previews/blocks/agent-composer";
import AgentQuickChatPreview from "../previews/blocks/agent-quick-chat";
import AgentMessagePreview from "../previews/blocks/agent-message";
import AgentThinkingPreview from "../previews/blocks/agent-thinking";
import AgentToolCallsPreview from "../previews/blocks/agent-tool-calls";
import AgentApprovalPreview from "../previews/blocks/agent-approval";
import AgentRunStatsPreview from "../previews/blocks/agent-run-stats";
import AgentTaskListPreview from "../previews/blocks/agent-task-list";
import type { Entry } from "../types";

const block = (...names: string[]) => names.map((n) => `components/blocks/${n}.tsx`);

export const blocks: Entry[] = [
  // Dashboards
  { Preview: KpiStripPreview, aka: ["metrics", "stats"], category: "Dashboards", dependencies: ["motion"], description: "Headline numbers with hints and small trends, the top row of an overview.", files: block("kpi-strip"), name: "KPI Strip", noWorstCase: true, section: "blocks", size: "full", slug: "kpi-strip" },
  { Preview: RevenueCardPreview, aka: ["chart card", "mrr"], category: "Dashboards", dependencies: ["motion", "d3-shape"], description: "One number, its change and its trend, with a range switch.", files: block("revenue-card"), name: "Revenue Card", noWorstCase: true, section: "blocks", size: "md", slug: "revenue-card" },
  { Preview: ActivityFeedPreview, aka: ["timeline", "history"], category: "Dashboards", description: "A record's history on a quiet timeline, with notes inline.", files: block("activity-feed"), name: "Activity Feed", noWorstCase: true, section: "blocks", size: "sm", slug: "activity-feed" },
  { Preview: NotchBarPreview, aka: ["top bar", "app header", "notch"], category: "Dashboards", dependencies: ["motion"], description: "An app top bar with the Notch in the middle: saves, undo and an agent at work all report there, never in a corner.", files: block("notch-bar"), name: "Notch Bar", noWorstCase: true, section: "blocks", size: "full", slug: "notch-bar" },
  // Records
  { Preview: RecordHeaderPreview, aka: ["record page", "profile"], category: "Records", description: "The top of a record: identity, status, actions, pipeline stage and tabs.", files: block("record-header"), name: "Record Header", section: "blocks", size: "full", slug: "record-header" },
  { Preview: MembersTablePreview, aka: ["data table", "list page"], category: "Records", description: "Search, view switch and bulk actions over a selectable table with paging.", files: block("members-table"), name: "Members Table", noWorstCase: true, section: "blocks", size: "full", slug: "members-table" },
  // Work
  { Preview: KanbanBoardPreview, aka: ["board", "tasks"], category: "Work", dependencies: ["motion"], description: "Cards in columns. Drag between columns, or use the arrow keys on a card.", files: block("kanban-board"), name: "Kanban Board", noWorstCase: true, section: "blocks", size: "full", slug: "kanban-board" },
  { Preview: InboxListPreview, aka: ["mail", "messages"], category: "Work", description: "Conversations with unread dots; arrow keys move through them.", files: block("inbox-list"), name: "Inbox List", noWorstCase: true, section: "blocks", size: "sm", slug: "inbox-list" },
  { Preview: MembershipWizardPreview, aka: ["wizard", "stepper", "checkout"], category: "Work", dependencies: ["motion"], description: "A three-step form with a live summary: plan, seats and billing, review.", files: block("membership-wizard"), name: "Membership Wizard", noWorstCase: true, section: "blocks", size: "md", slug: "membership-wizard" },
  // Developer
  { Preview: DiffViewerPreview, aka: ["pull request", "code review", "git diff"], category: "Developer", dependencies: ["motion"], description: "A pull request’s changes file by file, in one column or side by side, with folding.", files: ["components/blocks/diff-viewer.tsx"], name: "Diff Viewer", noWorstCase: true, section: "blocks", size: "full", slug: "diff-viewer" },
  { Preview: BranchGraphPreview, aka: ["git graph", "commits", "history"], category: "Developer", dependencies: [], description: "A repo's history in lanes. Point at a commit and the road to main lights up: where it branched and the merge that landed it.", files: block("branch-graph"), name: "Branch Graph", noWorstCase: true, section: "blocks", size: "full", slug: "branch-graph" },
  { Preview: LogStreamPreview, aka: ["logs", "tail", "console"], category: "Developer", dependencies: ["motion"], description: "A live log. Pin a line and it stays on top with its neighbours; scroll up and following pauses with a count of new lines.", files: block("log-stream"), name: "Log Stream", noWorstCase: true, section: "blocks", size: "full", slug: "log-stream" },
  { Preview: TerminalPreview, aka: ["shell", "console", "cli"], category: "Developer", dependencies: [], description: "A terminal session you can replay: click any past command and it types itself in and runs again. Tab completes.", files: block("terminal"), name: "Terminal", noWorstCase: true, section: "blocks", size: "md", slug: "terminal" },
  { Preview: FileTreePreview, aka: ["explorer", "files", "tree view"], category: "Developer", dependencies: [], description: "Files with the branch's changes rolled up into closed folders. Filter as you type, or show changed files only.", files: block("file-tree"), name: "File Tree", noWorstCase: true, section: "blocks", size: "sm", slug: "file-tree" },
  { Preview: CodeBlockPreview, aka: ["snippet", "syntax", "source"], category: "Developer", dependencies: [], description: "Code with tabs. Click a line number, Shift-click another, and Copy takes just those lines with an #L4-L9 anchor.", files: block("code-block"), name: "Code Block", noWorstCase: true, section: "blocks", size: "md", slug: "code-block" },
  { Preview: DeployPipelinePreview, aka: ["ci", "build", "deployment"], category: "Developer", dependencies: ["motion"], description: "Each stage against its usual time, so a slow step shows before it fails. Retry from the failed stage keeps what passed.", files: block("deploy-pipeline"), name: "Deploy Pipeline", noWorstCase: true, section: "blocks", size: "md", slug: "deploy-pipeline" },
  { Preview: WebhookInspectorPreview, aka: ["webhooks", "events", "replay"], category: "Developer", dependencies: ["motion"], description: "Deliveries and their payloads. Click any value to change it, see what you changed, and replay your version.", files: block("webhook-inspector"), name: "Webhook Inspector", noWorstCase: true, section: "blocks", size: "full", slug: "webhook-inspector" },
  { Preview: EnvEditorPreview, aka: ["environment variables", "secrets", "config"], category: "Developer", dependencies: ["motion"], description: "Variables by environment. Hold the eye to peek at a secret; paste a .env file to see what would change first.", files: block("env-editor"), name: "Env Editor", noWorstCase: true, section: "blocks", size: "full", slug: "env-editor" },
  // Sign-in
  { Preview: SignInFlowPreview, aka: ["login", "sign in", "sso", "auth", "two-factor"], category: "Sign-in", dependencies: ["motion"], description: "One card that changes shape: it spots single sign-on from the email domain as you type, fixes likely typos, then code and an optional second step.", files: block("sign-in-flow"), name: "Sign-in Flow", noWorstCase: true, section: "blocks", size: "md", slug: "sign-in-flow" },
  { Preview: InviteAcceptPreview, aka: ["invitation", "join team", "onboarding"], category: "Sign-in", dependencies: ["motion"], description: "An invite that shows who you'd join. Accept and your avatar slides into the row beside them.", files: block("invite-accept"), name: "Invite Accept", noWorstCase: true, section: "blocks", size: "sm", slug: "invite-accept" },
  { Preview: PasswordResetPreview, aka: ["forgot password", "reset", "recovery"], category: "Sign-in", dependencies: ["motion"], description: "Request, check your inbox with a direct link to your mail app, then a new password whose confirm field turns green as it matches.", files: block("password-reset"), name: "Password Reset", noWorstCase: true, section: "blocks", size: "sm", slug: "password-reset" },
  // Status
  { Preview: ErrorPagePreview, aka: ["403", "500", "503", "maintenance", "forbidden"], category: "Status", dependencies: ["motion"], description: "403, 500 and maintenance pages: the way out first, a reference to copy, progress while you wait.", files: ["components/blocks/error-page.tsx"], name: "Error Page", noWorstCase: true, section: "blocks", size: "md", slug: "error-page" },
  { Preview: NotFoundPreview, aka: ["404", "missing page"], category: "Status", dependencies: [], description: "A 404 that marks the exact part of the address that broke, with the closest real pages one click away.", files: block("not-found"), name: "Not Found", noWorstCase: true, section: "blocks", size: "md", slug: "not-found" },
  { Preview: OfflineQueuePreview, aka: ["offline", "no connection", "sync"], category: "Status", dependencies: ["motion"], description: "Changes made offline wait in line, with a backing-off check timer; when you reconnect they send themselves in order.", files: block("offline-queue"), name: "Offline Queue", noWorstCase: true, section: "blocks", size: "sm", slug: "offline-queue" },
  { Preview: LimitReachedPreview, aka: ["quota", "usage limit", "upgrade"], category: "Status", dependencies: [], description: "An allowance that ran out. Drag to top up and the bar grows past its end, priced as you go, or see when it refills.", files: block("limit-reached"), name: "Limit Reached", noWorstCase: true, section: "blocks", size: "md", slug: "limit-reached" },
  { Preview: NoResultsPreview, aka: ["empty search", "filters"], category: "Status", dependencies: ["motion"], description: "An empty search that shows which filter is in the way and how many results removing each would bring back.", files: block("no-results"), name: "No Results", noWorstCase: true, section: "blocks", size: "md", slug: "no-results" },
  { Preview: PaymentFailedPreview, aka: ["declined", "dunning", "billing"], category: "Status", dependencies: [], description: "A declined payment with the retries so far, the next one and the day access stops, all on one line.", files: block("payment-failed"), name: "Payment Failed", noWorstCase: true, section: "blocks", size: "sm", slug: "payment-failed" },
  { Preview: IncidentBannerPreview, aka: ["outage", "alert", "status"], category: "Status", dependencies: ["motion"], description: "A live incident banner. Close it and it shrinks into a pill with the clock still running, and a dot for new updates.", files: block("incident-banner"), name: "Incident Banner", noWorstCase: true, section: "blocks", size: "md", slug: "incident-banner" },
  { Preview: RequestAccessPreview, aka: ["permission", "locked", "share"], category: "Status", dependencies: [], description: "A locked page that shows who can let you in and how fast each usually answers, with anyone away moved down.", files: block("request-access"), name: "Request Access", noWorstCase: true, section: "blocks", size: "sm", slug: "request-access" },
  { Preview: StatusPagePreview, aka: ["uptime", "system status"], category: "Status", dependencies: [], description: "Pick your location and the headline speaks for it alone, with the services you rely on first and 60 days of each.", files: block("status-page"), name: "Status Page", noWorstCase: true, section: "blocks", size: "full", slug: "status-page" },
  { Preview: SaveBarPreview, aka: ["unsaved changes", "dirty form", "form footer"], category: "Forms", dependencies: ["motion"], description: "Rises when a form has unsaved changes and counts them. Cmd S saves from anywhere while it shows.", files: block("save-bar"), name: "Save Bar", noWorstCase: true, section: "blocks", size: "md", slug: "save-bar" },
  { Preview: ChatComposerPreview, aka: ["message box", "mentions", "reply box"], category: "Work", description: "Where a message gets written: Enter sends, and @ offers the people who match.", files: block("chat-composer"), name: "Chat Composer", noWorstCase: true, section: "blocks", size: "md", slug: "chat-composer" },
  { Preview: SelectionBarPreview, aka: ["bulk actions", "batch", "multi-select"], category: "Records", dependencies: ["motion"], description: "Rises once something is picked, counts the selection and holds the bulk actions. Escape clears.", files: block("selection-bar"), name: "Selection Bar", noWorstCase: true, section: "blocks", size: "md", slug: "selection-bar" },
  { Preview: NotificationCenterPreview, aka: ["bell", "notifications", "activity", "mentions"], category: "Work", dependencies: ["@ui-sdk/react", "motion"], description: "The bell with an unread count, and the list behind it by day or only mentions.", files: block("notification-center"), name: "Notification Center", noWorstCase: true, section: "blocks", size: "sm", slug: "notification-center" },
  { Preview: ShortcutSheetPreview, aka: ["keyboard shortcuts", "hotkeys", "cheat sheet", "help"], category: "Work", dependencies: ["@ui-sdk/react"], description: "Every shortcut on one sheet. Press ? to open it and type to narrow it down.", files: block("shortcut-sheet"), name: "Shortcut Sheet", noWorstCase: true, section: "blocks", size: "sm", slug: "shortcut-sheet" },
  { Preview: DataViewPreview, aka: ["data table", "collection", "list view", "saved views", "kanban", "board", "bulk actions", "csv export"], category: "Records", dependencies: ["@ui-sdk/react", "motion"], description: "Any list as a table, list or board: filter, sort, group, saved views, bulk actions, CSV, and cards that drag between columns.", files: block("data-view", "data-view-board"), name: "Data View", section: "blocks", size: "full", slug: "data-view" },
  { Preview: StepDialogPreview, aka: ["wizard", "stepper", "create flow", "multi-step form", "modal"], category: "Work", dependencies: ["@ui-sdk/react", "motion"], description: "A creation flow in steps inside a dialog, with a live preview. Enter continues; closing asks before discarding.", files: block("step-dialog"), name: "Step Dialog", noWorstCase: true, section: "blocks", size: "md", slug: "step-dialog" },
  { Preview: ClientWizardPreview, aka: ["new client", "new customer", "onboarding", "company form"], category: "Records", dependencies: ["@ui-sdk/react", "motion"], description: "Add a client company in five steps; the card beside it grows with each one, with a VAT check and a suggested plan.", files: block("client-wizard"), name: "Client Wizard", noWorstCase: true, section: "blocks", size: "md", slug: "client-wizard" },
  { Preview: InvoiceListPreview, aka: ["invoices", "billing list", "credit notes", "receivables table", "accounts receivable"], category: "Finance", dependencies: ["@ui-sdk/react", "motion"], description: "Invoices and credit notes by stage, with headline figures, reminders, mark paid, void and undoable deletes.", files: block("invoice-list"), name: "Invoice List", noWorstCase: true, section: "blocks", size: "full", slug: "invoice-list" },
  { Preview: LeadWizardPreview, aka: ["new lead", "add prospect", "lead form", "crm wizard", "intake"], category: "Sales", dependencies: ["@ui-sdk/react", "motion"], description: "Four steps to a new lead, with a duplicate check, needs, ranked locations and an owner, building a live lead card.", files: block("lead-wizard"), name: "Lead Wizard", noWorstCase: true, section: "blocks", size: "md", slug: "lead-wizard" },
  { Preview: MeetingWizardPreview, aka: ["schedule meeting", "new event", "invite", "book a room", "availability"], category: "Work", dependencies: ["@ui-sdk/react", "motion"], description: "Schedule a meeting in four steps with a day view of who's busy, the next free slot, rooms that fit and a live invite.", files: block("meeting-wizard"), name: "Meeting Wizard", noWorstCase: true, section: "blocks", size: "md", slug: "meeting-wizard" },
  { Preview: WorkflowWizardPreview, aka: ["new workflow", "automation", "trigger", "rule builder", "steps"], category: "Work", dependencies: ["@ui-sdk/react", "motion"], description: "Set up a workflow in four steps: a trigger, steps dragged into order with yes/no checks, where and whose, and a live flow.", files: block("workflow-wizard"), name: "Workflow Wizard", noWorstCase: true, section: "blocks", size: "md", slug: "workflow-wizard" },
  { Preview: SidebarEditorPreview, aka: ["navigation editor", "customise sidebar", "menu order"], category: "Forms", dependencies: ["motion"], description: "Reorder, hide and rename the app's sidebar with a live preview, then save.", files: block("sidebar-editor"), name: "Sidebar Editor", section: "blocks", size: "full", slug: "sidebar-editor" },
  { Preview: AgentComposerPreview, aka: ["prompt box", "chat input", "agent input", "mentions", "slash commands", "attachments"], category: "AI", dependencies: ["@ui-sdk/react", "motion"], description: "The agent's prompt box: @ for records, / for skills, files, a model slot, Stop while it works.", files: block("agent-composer"), height: 460, name: "Agent Composer", section: "blocks", size: "md", slug: "agent-composer" },
  { Preview: AgentQuickChatPreview, aka: ["quick chat", "ask ai", "assistant popover", "floating chat", "command j", "chat widget"], category: "AI", dependencies: ["@ui-sdk/react", "motion"], description: "Ask the agent from any page: ⌘J opens a small panel, a sheet on phones, with one streamed reply.", files: block("agent-quick-chat"), height: 520, name: "Agent Quick Chat", section: "blocks", size: "md", slug: "agent-quick-chat" },
  { Preview: AgentMessagePreview, aka: ["chat message", "streaming", "assistant reply", "markdown", "citations"], category: "AI", dependencies: ["@ui-sdk/react", "motion"], description: "An agent's answer as it streams, with record chips, then copy, feedback and retry.", files: block("agent-message"), name: "Agent Message", section: "blocks", size: "md", slug: "agent-message" },
  { Preview: AgentThinkingPreview, aka: ["reasoning", "chain of thought", "thinking", "loading state"], category: "AI", dependencies: ["motion"], description: "Thinking with a live count and the newest thought, folding to Thought for 4.2s.", files: block("agent-thinking"), name: "Agent Thinking", section: "blocks", size: "md", slug: "agent-thinking" },
  { Preview: AgentToolCallsPreview, aka: ["tool calls", "function calls", "tool use", "steps", "trace"], category: "AI", dependencies: ["@ui-sdk/react", "motion"], description: "Back-to-back tool calls as one line that opens to each call's time, input and result.", files: block("agent-tool-calls"), name: "Agent Tool Calls", section: "blocks", size: "md", slug: "agent-tool-calls" },
  { Preview: AgentApprovalPreview, aka: ["approval", "human in the loop", "confirm action", "tool approval", "permission"], category: "AI", dependencies: ["@ui-sdk/react", "motion"], description: "An agent's action held for a yes: who it reaches, the draft to edit, then Approve or Decline.", files: block("agent-approval"), name: "Agent Approval", section: "blocks", size: "md", slug: "agent-approval" },
  { Preview: AgentRunStatsPreview, aka: ["run stats", "usage", "tokens", "loading stats", "cost", "timeline", "trace"], category: "AI", dependencies: ["motion"], description: "A run's time, tokens, steps and model on one line that opens to a timeline of every step.", files: block("agent-run-stats"), name: "Agent Run Stats", section: "blocks", size: "md", slug: "agent-run-stats" },
  { Preview: AgentTaskListPreview, aka: ["task list", "plan", "todo", "checklist", "steps", "progress"], category: "AI", dependencies: ["@ui-sdk/react", "motion"], description: "The agent's plan as live rows with a count and a bar, folding to the current task.", files: block("agent-task-list"), name: "Agent Task List", section: "blocks", size: "md", slug: "agent-task-list" },
];
