import ActivityFeedPreview from "../previews/blocks/activity-feed";
import InboxListPreview from "../previews/blocks/inbox-list";
import KanbanBoardPreview from "../previews/blocks/kanban-board";
import KpiStripPreview from "../previews/blocks/kpi-strip";
import MembersTablePreview from "../previews/blocks/members-table";
import MembershipWizardPreview from "../previews/blocks/membership-wizard";
import RecordHeaderPreview from "../previews/blocks/record-header";
import RevenueCardPreview from "../previews/blocks/revenue-card";
import DiffViewerPreview from "../previews/blocks/diff-viewer";
import BranchGraphPreview from "../previews/blocks/branch-graph";
import FileTreePreview from "../previews/blocks/file-tree";
import CodeBlockPreview from "../previews/blocks/code-block";
import TerminalPreview from "../previews/blocks/terminal";
import LogStreamPreview from "../previews/blocks/log-stream";
import DeployPipelinePreview from "../previews/blocks/deploy-pipeline";
import WebhookInspectorPreview from "../previews/blocks/webhook-inspector";
import EnvEditorPreview from "../previews/blocks/env-editor";
import type { Entry } from "../types";

const block = (...names: string[]) => names.map((n) => `components/blocks/${n}.tsx`);

export const blocks: Entry[] = [
  // Dashboards
  { Preview: KpiStripPreview, aka: ["metrics", "stats"], category: "Dashboards", dependencies: ["motion"], description: "Headline numbers with hints and small trends, the top row of an overview.", files: block("kpi-strip"), name: "KPI Strip", noWorstCase: true, section: "blocks", size: "full", slug: "kpi-strip" },
  { Preview: RevenueCardPreview, aka: ["chart card", "mrr"], category: "Dashboards", dependencies: ["motion", "d3-shape"], description: "One number, its change and its trend, with a range switch.", files: block("revenue-card"), name: "Revenue Card", noWorstCase: true, section: "blocks", size: "md", slug: "revenue-card" },
  { Preview: ActivityFeedPreview, aka: ["timeline", "history"], category: "Dashboards", description: "A record's history on a quiet timeline, with notes inline.", files: block("activity-feed"), name: "Activity Feed", noWorstCase: true, section: "blocks", size: "sm", slug: "activity-feed" },
  // Records
  { Preview: RecordHeaderPreview, aka: ["record page", "profile"], category: "Records", description: "The top of a record: identity, status, actions, pipeline stage and tabs.", files: block("record-header"), name: "Record Header", section: "blocks", size: "full", slug: "record-header" },
  { Preview: MembersTablePreview, aka: ["data table", "list page"], category: "Records", description: "Search, view switch and bulk actions over a selectable table with paging.", files: block("members-table"), name: "Members Table", noWorstCase: true, section: "blocks", size: "full", slug: "members-table" },
  // Work
  { Preview: KanbanBoardPreview, aka: ["board", "tasks"], category: "Work", dependencies: ["motion"], description: "Cards in columns. Drag between columns, or use the arrow keys on a card.", files: block("kanban-board"), name: "Kanban Board", noWorstCase: true, section: "blocks", size: "full", slug: "kanban-board" },
  { Preview: InboxListPreview, aka: ["mail", "messages"], category: "Work", description: "Conversations with unread dots; arrow keys move through them.", files: block("inbox-list"), name: "Inbox List", noWorstCase: true, section: "blocks", size: "sm", slug: "inbox-list" },
  { Preview: MembershipWizardPreview, aka: ["wizard", "stepper", "checkout"], category: "Work", dependencies: ["motion"], description: "A three-step form with a live summary: plan, seats and billing, review.", files: block("membership-wizard"), name: "Membership Wizard", noWorstCase: true, section: "blocks", size: "md", slug: "membership-wizard" },
  // Developer
  { Preview: DiffViewerPreview, aka: ["pull request", "code review", "git diff"], category: "Developer", dependencies: ["motion"], description: "A pull request’s changes file by file, in one column or side by side, with folding.", files: ["components/blocks/diff-viewer.tsx"], name: "Diff Viewer", noWorstCase: true, section: "blocks", size: "full", slug: "diff-viewer" },
  { Preview: BranchGraphPreview, aka: ["git log", "commits"], category: "Developer", dependencies: ["motion"], description: "A git log as a graph: a lane per branch, curved merges, refs and tags on their commits.", files: ["components/blocks/branch-graph.tsx"], name: "Branch Graph", noWorstCase: true, section: "blocks", size: "md", slug: "branch-graph" },
  { Preview: FileTreePreview, aka: ["explorer", "folders"], category: "Developer", dependencies: ["motion"], description: "A project tree with arrow keys, git changes in colour, F2 to rename and drag to move.", files: ["components/blocks/file-tree.tsx"], name: "File Tree", noWorstCase: true, section: "blocks", size: "sm", slug: "file-tree" },
  { Preview: CodeBlockPreview, aka: ["syntax", "snippet"], category: "Developer", dependencies: ["motion"], description: "File tabs, syntax colour, click-to-highlight lines, a diff view, wrap and copy.", files: ["components/blocks/code-block.tsx"], name: "Code Block", noWorstCase: true, section: "blocks", size: "md", slug: "code-block" },
  { Preview: TerminalPreview, aka: ["shell", "cli"], category: "Developer", dependencies: ["motion"], description: "A terminal that replays a session with typed commands, colour output and spinners.", files: ["components/blocks/terminal.tsx"], name: "Terminal", noWorstCase: true, section: "blocks", size: "sm", slug: "terminal" },
  { Preview: LogStreamPreview, aka: ["logs", "tail"], category: "Developer", dependencies: ["motion"], description: "Live logs with level filters, search that highlights, pause and follow.", files: ["components/blocks/log-stream.tsx"], name: "Log Stream", noWorstCase: true, section: "blocks", size: "md", slug: "log-stream" },
  { Preview: DeployPipelinePreview, aka: ["ci", "build", "stages"], category: "Developer", dependencies: ["motion"], description: "Install, build, test and deploy as stages that light up, with live timers and a log peek.", files: ["components/blocks/deploy-pipeline.tsx"], name: "Deploy Pipeline", noWorstCase: true, section: "blocks", size: "sm", slug: "deploy-pipeline" },
  { Preview: WebhookInspectorPreview, aka: ["webhooks", "deliveries"], category: "Developer", dependencies: ["motion"], description: "Deliveries with status and latency, a payload and response pane, and Redeliver.", files: ["components/blocks/webhook-inspector.tsx"], name: "Webhook Inspector", noWorstCase: true, section: "blocks", size: "full", slug: "webhook-inspector" },
  { Preview: EnvEditorPreview, aka: ["environment variables", "secrets"], category: "Developer", dependencies: ["motion"], description: "Variables with a column per environment, masked secrets, inline edits and .env paste.", files: ["components/blocks/env-editor.tsx"], name: "Env Editor", noWorstCase: true, section: "blocks", size: "full", slug: "env-editor" },
];
