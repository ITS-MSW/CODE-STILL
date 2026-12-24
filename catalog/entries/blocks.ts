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
import SignInPreview from "../previews/blocks/sign-in";
import SignInCardPreview from "../previews/blocks/sign-in-card";
import SignUpPreview from "../previews/blocks/sign-up";
import SplitSignUpPreview from "../previews/blocks/split-sign-up";
import ForgotPasswordPreview from "../previews/blocks/forgot-password";
import VerifyEmailPreview from "../previews/blocks/verify-email";
import TwoStepSetupPreview from "../previews/blocks/two-step-setup";
import WaitlistPreview from "../previews/blocks/waitlist";
import ErrorPagePreview from "../previews/blocks/error-page";
import NotFoundPreview from "../previews/blocks/not-found";
import SomethingWentWrongPreview from "../previews/blocks/something-went-wrong";
import RequestAccessPreview from "../previews/blocks/request-access";
import ConnectionLostPreview from "../previews/blocks/connection-lost";
import LimitReachedPreview from "../previews/blocks/limit-reached";
import NoResultsPreview from "../previews/blocks/no-results";
import PaymentFailedPreview from "../previews/blocks/payment-failed";
import IncidentBannerPreview from "../previews/blocks/incident-banner";
import StatusPagePreview from "../previews/blocks/status-page";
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
  // Auth
  { Preview: SignInPreview, aka: ["login", "log in"], category: "Auth", dependencies: ["motion"], description: "Passkey and SSO side by side, email and password with a show toggle, a shake when it’s wrong and a check when you’re in.", files: ["components/blocks/sign-in.tsx"], name: "Sign In", noWorstCase: true, section: "blocks", size: "sm", slug: "sign-in" },
  { Preview: SignInCardPreview, aka: ["magic link", "login"], category: "Auth", dependencies: ["motion"], description: "Email and password with a one-tap switch to magic links, passkey and SSO, and a calm check-your-inbox state.", files: ["components/blocks/sign-in-card.tsx"], name: "Sign In Card", noWorstCase: true, section: "blocks", size: "sm", slug: "sign-in-card" },
  { Preview: SignUpPreview, aka: ["register", "create account"], category: "Auth", dependencies: ["motion"], description: "Name, work email and a password whose length hint ticks green as you type, with inline errors.", files: ["components/blocks/sign-up.tsx"], name: "Sign Up", noWorstCase: true, section: "blocks", size: "sm", slug: "sign-up" },
  { Preview: SplitSignUpPreview, aka: ["onboarding", "register"], category: "Auth", dependencies: ["motion"], description: "A form that validates as you go beside a product glimpse and rotating customer quotes.", files: ["components/blocks/split-sign-up.tsx"], name: "Split Sign Up", noWorstCase: true, section: "blocks", size: "full", slug: "split-sign-up" },
  { Preview: ForgotPasswordPreview, aka: ["reset password"], category: "Auth", dependencies: ["motion"], description: "Ask for a reset link, then a confirmation with the address, a resend countdown and a way back.", files: ["components/blocks/forgot-password.tsx"], name: "Forgot Password", noWorstCase: true, section: "blocks", size: "sm", slug: "forgot-password" },
  { Preview: VerifyEmailPreview, aka: ["otp", "one-time code"], category: "Auth", dependencies: ["motion"], description: "The six-digit code step, split 3 and 3, with a shake on a wrong code and a resend timer.", files: ["components/blocks/verify-email.tsx"], name: "Verify Email", noWorstCase: true, section: "blocks", size: "sm", slug: "verify-email" },
  { Preview: TwoStepSetupPreview, aka: ["2fa", "mfa", "authenticator"], category: "Auth", dependencies: ["motion"], description: "Turn on authenticator two-step sign-in: scan or copy the key, type the code, keep backup codes.", files: ["components/blocks/two-step-setup.tsx"], name: "Two-Step Setup", noWorstCase: true, section: "blocks", size: "md", slug: "two-step-setup" },
  { Preview: WaitlistPreview, aka: ["early access", "referrals"], category: "Auth", dependencies: ["motion"], description: "Your place in line rolls down as friends join through your referral link.", files: ["components/blocks/waitlist.tsx"], name: "Waitlist", noWorstCase: true, section: "blocks", size: "sm", slug: "waitlist" },
  // Status
  { Preview: ErrorPagePreview, aka: ["403", "500", "503", "maintenance", "forbidden"], category: "Status", dependencies: ["motion"], description: "403, 500 and maintenance pages: the way out first, a reference to copy, progress while you wait.", files: ["components/blocks/error-page.tsx"], name: "Error Page", noWorstCase: true, section: "blocks", size: "md", slug: "error-page" },
  { Preview: NotFoundPreview, aka: ["404"], category: "Status", dependencies: ["motion"], description: "A 404 with a did-you-mean fix for the typo, inline search and popular links.", files: ["components/blocks/not-found.tsx"], name: "Not Found", noWorstCase: true, section: "blocks", size: "md", slug: "not-found" },
  { Preview: SomethingWentWrongPreview, aka: ["error boundary", "crash"], category: "Status", dependencies: ["motion"], description: "An app error with Try again that recovers, copyable error details and a quiet Report link.", files: ["components/blocks/something-went-wrong.tsx"], name: "Something Went Wrong", noWorstCase: true, section: "blocks", size: "md", slug: "something-went-wrong" },
  { Preview: RequestAccessPreview, aka: ["private", "permission"], category: "Status", dependencies: ["motion"], description: "A private page: who you’re signed in as, a switch account menu, a note and a resend that unlocks later.", files: ["components/blocks/request-access.tsx"], name: "Request Access", noWorstCase: true, section: "blocks", size: "md", slug: "request-access" },
  { Preview: ConnectionLostPreview, aka: ["offline", "reconnect"], category: "Status", dependencies: ["motion"], description: "An offline banner that counts saved changes, retries with backoff and slides away when back online.", files: ["components/blocks/connection-lost.tsx"], name: "Connection Lost", noWorstCase: true, section: "blocks", size: "md", slug: "connection-lost" },
  { Preview: LimitReachedPreview, aka: ["quota", "usage limit"], category: "Status", dependencies: ["motion"], description: "A full meter, a countdown to the reset, what still works, and an upgrade that rescales in place.", files: ["components/blocks/limit-reached.tsx"], name: "Limit Reached", noWorstCase: true, section: "blocks", size: "md", slug: "limit-reached" },
  { Preview: NoResultsPreview, aka: ["empty search"], category: "Status", dependencies: ["motion"], description: "An empty search that suggests the spelling fix, names the filter hiding matches and offers popular searches.", files: ["components/blocks/no-results.tsx"], name: "No Results", noWorstCase: true, section: "blocks", size: "md", slug: "no-results" },
  { Preview: PaymentFailedPreview, aka: ["declined", "dunning", "billing"], category: "Status", dependencies: ["motion"], description: "A declined renewal with the card and reason, a grace countdown, and retry or switch card right there.", files: ["components/blocks/payment-failed.tsx"], name: "Payment Failed", noWorstCase: true, section: "blocks", size: "md", slug: "payment-failed" },
  { Preview: IncidentBannerPreview, aka: ["outage", "status"], category: "Status", dependencies: ["motion"], description: "A banner that moves through investigating, identified, monitoring and resolved, with its timeline below.", files: ["components/blocks/incident-banner.tsx"], name: "Incident Banner", noWorstCase: true, section: "blocks", size: "md", slug: "incident-banner" },
  { Preview: StatusPagePreview, aka: ["uptime", "incidents"], category: "Status", dependencies: ["motion"], description: "A public status page: a banner, 90 days of uptime bars you can scrub, incidents and subscribe.", files: ["components/blocks/status-page.tsx"], name: "Status Page", noWorstCase: true, section: "blocks", size: "full", slug: "status-page" },
];
