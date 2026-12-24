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
  // Status
  { Preview: ErrorPagePreview, aka: ["403", "500", "503", "maintenance", "forbidden"], category: "Status", dependencies: ["motion"], description: "403, 500 and maintenance pages: the way out first, a reference to copy, progress while you wait.", files: ["components/blocks/error-page.tsx"], name: "Error Page", noWorstCase: true, section: "blocks", size: "md", slug: "error-page" },
];
