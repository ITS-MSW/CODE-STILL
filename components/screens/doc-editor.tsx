"use client";

import { Extension, type JSONContent, Mark, mergeAttributes } from "@tiptap/core";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent, type Editor as TiptapEditor, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  BoldIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CodeXmlIcon,
  CopyIcon,
  FileTextIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  HighlighterIcon,
  HistoryIcon,
  ItalicIcon,
  LinkIcon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  MessageSquareDotIcon,
  MessageSquareIcon,
  MinusIcon,
  MoreHorizontalIcon,
  PanelRightIcon,
  SearchIcon,
  StrikethroughIcon,
  TextQuoteIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/base/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { Textarea } from "@/components/base/textarea";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type DocStatus = "Draft" | "In review" | "Published";

export interface DocComment {
  id: string;
  author: string;
  text: string;
  /** How long ago, as shown, e.g. "2h". */
  at: string;
  replies: { author: string; text: string; at: string }[];
  resolved?: boolean;
}

export interface DocVersion {
  id: string;
  /** When it was saved, as shown. */
  at: string;
  author: string;
  /** The document at that point, as HTML. */
  content: string;
}

export interface DocEditorProps {
  title: string;
  /** Starting content as HTML. Comments are `<span data-comment="id">` ranges. */
  content: string;
  /** Where the document lives, shown before the title. */
  path: string[];
  status: DocStatus;
  /** The signed-in person. New comments and replies are theirs. */
  me: string;
  editedAt: string;
  /** Others with the document open right now. */
  viewers: string[];
  access: { name: string; role: string }[];
  comments: DocComment[];
  /** Saved versions, newest first. The first is the current one. */
  versions: DocVersion[];
  /** A stored body (HTML) to open in place of `content`. */
  initialContent?: string;
  /** A stored title to open in place of `title`. */
  initialTitle?: string;
  /** A stored status to open in place of `status`. */
  initialStatus?: DocStatus;
  /** Stored comments to open in place of `comments`. */
  initialComments?: DocComment[];
  /** Whether anyone at the company can open it by link. Defaults to on. */
  initialLinkShared?: boolean;
  /** The body as HTML, once typing settles, after a restore or undo, and on unmount if unsent. */
  onChange?: (html: string) => void;
  /** The title, once typing settles (and on unmount if unsent). */
  onTitleChange?: (title: string) => void;
  /** The status was picked from its menu. */
  onStatusChange?: (status: DocStatus) => void;
  /** A new comment was posted. Its anchor arrives with the next `onChange`. */
  onComment?: (comment: DocComment) => void;
  /** Someone replied in a thread. */
  onReply?: (commentId: string, reply: DocComment["replies"][number]) => void;
  /** A thread was resolved, or `false` when the resolve was undone. */
  onResolve?: (commentId: string, resolved: boolean) => void;
  /** The people list or link setting changed: invite, role, remove, link switch. */
  onAccessChange?: (access: DocEditorProps["access"], linkShared: boolean) => void;
  /** A saved version was restored, or the one before when the restore was undone. */
  onRestoreVersion?: (versionId: string | undefined) => void;
  className?: string;
}

type Side = "outline" | "comments";

interface Block {
  id: string;
  name: string;
  group: string;
  /** The markdown shortcut that makes the same block. */
  hint?: string;
  keys: string[];
  Icon: React.ComponentType<{ className?: string }>;
  active: (e: TiptapEditor) => boolean;
  run: (e: TiptapEditor) => void;
}

const BLOCKS: Block[] = [
  { active: (e) => e.isActive("paragraph"), group: "Basic", Icon: FileTextIcon, id: "p", keys: ["text", "paragraph"], name: "Text", run: (e) => e.chain().focus().setParagraph().run() },
  { active: (e) => e.isActive("heading", { level: 1 }), group: "Basic", hint: "#", Icon: Heading1Icon, id: "h1", keys: ["heading", "title", "h1"], name: "Heading 1", run: (e) => e.chain().focus().setHeading({ level: 1 }).run() },
  { active: (e) => e.isActive("heading", { level: 2 }), group: "Basic", hint: "##", Icon: Heading2Icon, id: "h2", keys: ["heading", "subtitle", "h2"], name: "Heading 2", run: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { active: (e) => e.isActive("heading", { level: 3 }), group: "Basic", hint: "###", Icon: Heading3Icon, id: "h3", keys: ["heading", "h3"], name: "Heading 3", run: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { active: (e) => e.isActive("bulletList"), group: "Lists", hint: "-", Icon: ListIcon, id: "ul", keys: ["bullet", "list"], name: "Bulleted list", run: (e) => e.chain().focus().toggleBulletList().run() },
  { active: (e) => e.isActive("orderedList"), group: "Lists", hint: "1.", Icon: ListOrderedIcon, id: "ol", keys: ["number", "list", "steps"], name: "Numbered list", run: (e) => e.chain().focus().toggleOrderedList().run() },
  { active: (e) => e.isActive("taskList"), group: "Lists", hint: "[]", Icon: ListChecksIcon, id: "todo", keys: ["todo", "task", "check", "list"], name: "To-do list", run: (e) => e.chain().focus().toggleTaskList().run() },
  { active: (e) => e.isActive("blockquote"), group: "Blocks", hint: ">", Icon: TextQuoteIcon, id: "quote", keys: ["quote", "callout"], name: "Quote", run: (e) => e.chain().focus().toggleBlockquote().run() },
  { active: (e) => e.isActive("codeBlock"), group: "Blocks", hint: "```", Icon: CodeXmlIcon, id: "code", keys: ["code", "snippet"], name: "Code", run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { active: () => false, group: "Blocks", hint: "---", Icon: MinusIcon, id: "hr", keys: ["divider", "line", "rule"], name: "Divider", run: (e) => e.chain().focus().setHorizontalRule().run() },
];

const TURN_INTO = BLOCKS.filter((b) => b.id !== "hr");

const STATUS_DOT: Record<DocStatus, string> = { Draft: "bg-status-gray", "In review": "bg-status-amber", Published: "bg-success" };

const TEMPLATES: { name: string; html: string }[] = [
  { html: "<h2>Agenda</h2><ul><li><p></p></li></ul><h2>Decisions</h2><p></p><h2>Next steps</h2><ul data-type=\"taskList\"><li data-type=\"taskItem\" data-checked=\"false\"><p></p></li></ul>", name: "Meeting notes" },
  { html: "<h2>Getting in</h2><p></p><h2>Meeting rooms</h2><p></p><h2>Quiet areas</h2><p></p>", name: "House rules" },
  { html: "<h2>Before</h2><ul data-type=\"taskList\"><li data-type=\"taskItem\" data-checked=\"false\"><p></p></li></ul><h2>On the day</h2><ul data-type=\"taskList\"><li data-type=\"taskItem\" data-checked=\"false\"><p></p></li></ul>", name: "Checklist" },
];

const PROSE = cn(
  "outline-none [&>*:first-child]:mt-0",
  "[&_h1]:mt-7 [&_h1]:font-semibold [&_h1]:text-2xl [&_h1]:tracking-tight [&_h2]:mt-6 [&_h2]:font-semibold [&_h2]:text-lg [&_h3]:mt-4 [&_h3]:font-medium [&_p]:my-2",
  "[&_blockquote]:my-3 [&_blockquote]:border-primary/50 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
  "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em] [&_pre]:my-3 [&_pre]:rounded-lg [&_pre]:bg-code [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre]:text-code-foreground",
  "[&_hr]:my-6 [&_hr]:border-border [&_li]:my-0.5 [&_li_p]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5",
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0.5 [&_li[data-checked]]:flex [&_li[data-checked]]:items-start [&_li[data-checked]]:gap-2.5 [&_li[data-checked]>div]:min-w-0 [&_li[data-checked]>div]:flex-1",
  "[&_li[data-checked]>label]:mt-[0.3rem] [&_li[data-checked]_input]:size-3.5 [&_li[data-checked]_input]:cursor-pointer [&_li[data-checked]_input]:accent-primary [&_li[data-checked=true]>div]:text-muted-foreground [&_li[data-checked=true]>div]:line-through [&_li[data-checked=true]>div]:decoration-muted-foreground/50",
  "[&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/40 [&_a]:underline-offset-2 [&_mark]:rounded-sm [&_mark]:bg-status-amber/30 [&_mark]:px-0.5 [&_mark]:text-inherit",
  "[&_[data-comment]]:cursor-pointer [&_[data-comment]]:rounded-sm [&_[data-comment]]:bg-status-amber/15 [&_[data-comment]]:shadow-[inset_0_-2px_0_var(--color-status-amber)]",
  "[&_.look-hit]:rounded-sm [&_.look-hit]:bg-status-amber/35 [&_.look-now]:bg-primary/35 [&_.look-now]:ring-1 [&_.look-now]:ring-primary [&_.look-thread]:bg-status-amber/40",
  "[&_p.is-empty:first-child::before]:pointer-events-none [&_p.is-empty::before]:float-left [&_p.is-empty::before]:h-0 [&_p.is-empty::before]:text-muted-foreground/60 [&_p.is-empty::before]:content-[attr(data-placeholder)]",
);

/* ---------- Tiptap extensions ---------- */

const CommentMark = Mark.create({
  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-comment"),
        renderHTML: (attrs) => ({ "data-comment": attrs.id as string }),
      },
    };
  },
  inclusive: false,
  name: "comment",
  parseHTML() {
    return [{ tag: "span[data-comment]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

const HighlightMark = Mark.create({
  addKeyboardShortcuts() {
    return { "Mod-Shift-h": () => this.editor.commands.toggleMark(this.name) };
  },
  name: "highlight",
  parseHTML() {
    return [{ tag: "mark" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["mark", HTMLAttributes, 0];
  },
});

interface LookState {
  query: string;
  current: number;
  thread: string | null;
}

const lookKey = new PluginKey<LookState>("look");

function findAll(doc: PMNode, query: string) {
  const found: { from: number; to: number }[] = [];
  const q = query.toLowerCase();
  if (!q) return found;
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const text = node.text.toLowerCase();
    let at = text.indexOf(q);
    while (at >= 0) {
      found.push({ from: pos + at, to: pos + at + q.length });
      at = text.indexOf(q, at + q.length);
    }
  });
  return found;
}

function threadRanges(doc: PMNode, id: string) {
  const ranges: { from: number; to: number; mark: ReturnType<PMNode["marks"]["find"]> }[] = [];
  doc.descendants((node, pos) => {
    const mark = node.marks.find((m) => m.type.name === "comment" && m.attrs.id === id);
    if (node.isText && mark) ranges.push({ from: pos, mark, to: pos + node.nodeSize });
  });
  return ranges;
}

/** Paints find matches and the open comment thread without touching the document. */
const Look = Extension.create({
  addProseMirrorPlugins() {
    return [
      new Plugin<LookState>({
        key: lookKey,
        props: {
          decorations(state) {
            const now = lookKey.getState(state);
            if (!now) return DecorationSet.empty;
            const decos = findAll(state.doc, now.query).map((r, i) => Decoration.inline(r.from, r.to, { class: i === now.current ? "look-hit look-now" : "look-hit" }));
            if (now.thread) for (const r of threadRanges(state.doc, now.thread)) decos.push(Decoration.inline(r.from, r.to, { class: "look-thread" }));
            return DecorationSet.create(state.doc, decos);
          },
        },
        state: {
          apply: (tr, value) => tr.getMeta(lookKey) ?? value,
          init: () => ({ current: 0, query: "", thread: null }),
        },
      }),
    ];
  },
  name: "look",
});

function look(editor: TiptapEditor, patch: Partial<LookState>) {
  const now = lookKey.getState(editor.state);
  if (!now) return;
  editor.view.dispatch(editor.state.tr.setMeta(lookKey, { ...now, ...patch }));
}

/* ---------- Markdown export ---------- */

function inline(nodes: JSONContent[] = []) {
  return nodes
    .map((n) => {
      if (n.type === "hardBreak") return "  \n";
      let t = n.text ?? "";
      for (const m of n.marks ?? []) {
        if (m.type === "bold") t = `**${t}**`;
        else if (m.type === "italic") t = `_${t}_`;
        else if (m.type === "strike") t = `~~${t}~~`;
        else if (m.type === "code") t = `\`${t}\``;
        else if (m.type === "link") t = `[${t}](${String(m.attrs?.href ?? "")})`;
      }
      return t;
    })
    .join("");
}

function toMarkdown(node: JSONContent, indent = ""): string {
  const kids = node.content ?? [];
  switch (node.type) {
    case "doc":
      return kids
        .map((n) => toMarkdown(n))
        .filter(Boolean)
        .join("\n\n");
    case "heading":
      return `${"#".repeat(Number(node.attrs?.level ?? 1))} ${inline(kids)}`;
    case "blockquote":
      return kids.map((n) => `> ${toMarkdown(n)}`).join("\n>\n");
    case "codeBlock":
      return `\`\`\`\n${inline(kids)}\n\`\`\``;
    case "horizontalRule":
      return "---";
    case "bulletList":
    case "orderedList":
    case "taskList":
      return kids
        .map((item, i) => {
          const bullet = node.type === "orderedList" ? `${i + 1}.` : node.type === "taskList" ? `- [${item.attrs?.checked ? "x" : " "}]` : "-";
          const [first, ...rest] = item.content ?? [];
          return `${indent}${bullet} ${first ? toMarkdown(first) : ""}${rest.map((r) => `\n${toMarkdown(r, `${indent}  `)}`).join("")}`;
        })
        .join("\n");
    default:
      return inline(kids);
  }
}

/* ---------- Screen ---------- */

/**
 * A document editor for house rules, guides and handbooks. Type / for
 * blocks, select text for formatting and comments, ⌘F to find and replace,
 * and restore any saved version. Built on Tiptap.
 */
export function DocEditor(props: DocEditorProps) {
  // Tiptap creates ids with Math.random, so the editor only renders in the browser.
  const client = React.useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!client) return <div aria-busy className={cn("h-[38rem] rounded-2xl border bg-background", props.className)} />;
  return <Editor {...props} />;
}

const noop = () => () => {};

interface Outline {
  headings: { level: number; pos: number; text: string }[];
  words: number;
  current?: number;
  picked: number;
}

function outline(e: TiptapEditor): Outline {
  const headings: Outline["headings"] = [];
  e.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading") headings.push({ level: node.attrs.level as number, pos, text: node.textContent });
  });
  const words = e.state.doc.textContent.trim().split(/\s+/).filter(Boolean).length;
  const { from, to } = e.state.selection;
  return { current: headings.findLast((h) => h.pos <= from)?.pos, headings, picked: e.state.doc.textBetween(from, to, " ").length, words };
}

const filterBlocks = (query: string) => BLOCKS.filter((b) => [b.name.toLowerCase(), ...b.keys].some((k) => k.startsWith(query.toLowerCase())));

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

function Editor({
  title: titleProp,
  content: contentProp,
  path,
  status: statusProp,
  me,
  editedAt,
  viewers,
  access: initialAccess,
  comments: commentsProp,
  versions,
  initialContent,
  initialTitle,
  initialStatus,
  initialComments,
  initialLinkShared = true,
  onChange,
  onTitleChange,
  onStatusChange,
  onComment,
  onReply,
  onResolve,
  onAccessChange,
  onRestoreVersion,
  className,
}: DocEditorProps) {
  const reduce = useReducedMotion();
  const content = initialContent ?? contentProp;
  const [title, setTitle] = React.useState(initialTitle ?? titleProp);
  const [status, setStatus] = React.useState(initialStatus ?? statusProp);
  const [saved, setSaved] = React.useState(true);
  // Bumped on every edit, so saving waits until typing stops.
  const [edits, setEdits] = React.useState(0);
  const [side, setSide] = React.useState<Side | null>("outline");
  const [sideOpened, setSideOpened] = React.useState(false);
  const [focusMode, setFocusMode] = React.useState(false);
  const [wide, setWide] = React.useState(false);
  const [slash, setSlash] = React.useState<{ query: string; x: number; y: number } | null>(null);
  const [pick, setPick] = React.useState(0);
  const [bubble, setBubble] = React.useState<{ x: number; y: number } | null>(null);
  const [linking, setLinking] = React.useState<string | null>(null);
  const [comments, setComments] = React.useState(initialComments ?? commentsProp);
  const [thread, setThread] = React.useState<string | null>(null);
  const [showResolved, setShowResolved] = React.useState(false);
  const [find, setFind] = React.useState<{ query: string; replace: string; index: number; replacing: boolean } | null>(null);
  const [notice, setNotice] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const [access, setAccess] = React.useState(initialAccess);
  const [invite, setInvite] = React.useState("");
  const [linkShared, setLinkShared] = React.useState(initialLinkShared);
  const [copied, setCopied] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [version, setVersion] = React.useState(versions[0]?.id);
  const ids = React.useRef(0);
  const root = React.useRef<HTMLDivElement>(null);
  const wrap = React.useRef<HTMLDivElement>(null);
  const scroller = React.useRef<HTMLDivElement>(null);
  const bubbleRef = React.useRef<HTMLDivElement>(null);
  const findInput = React.useRef<HTMLInputElement>(null);

  // What changed since the host last heard; sent when typing settles.
  const unsent = React.useRef<{ body: boolean; title: string | null }>({ body: false, title: null });

  const say = (text: string, undo?: () => void) => setNotice({ id: ++ids.current, text, undo });

  const matches = slash ? filterBlocks(slash.query) : [];
  // The editor's handlers are created once, so they read live state through a ref.
  const live = React.useRef({ addComment: () => {}, matches, openFind: () => {}, pick, slash, startLink: () => {} });

  const apply = (editor: TiptapEditor, block: Block) => {
    const { $from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from: $from.start(), to: $from.pos }).run();
    block.run(editor);
    setSlash(null);
  };

  const editor = useEditor({
    content,
    editorProps: {
      attributes: { "aria-label": "Document body", class: PROSE },
      handleClick: (view, pos) => {
        const mark = view.state.doc
          .resolve(pos)
          .marks()
          .find((m) => m.type.name === "comment");
        if (mark) openThread(mark.attrs.id as string, false);
        return false;
      },
      handleKeyDown: (_view, event) => {
        const m = live.current;
        const mod = event.metaKey || event.ctrlKey;
        if (m.slash && m.matches.length > 0) {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            setPick((p) => (p + (event.key === "ArrowDown" ? 1 : m.matches.length - 1)) % m.matches.length);
            return true;
          }
          if (event.key === "Enter" || event.key === "Tab") {
            const block = m.matches[m.pick];
            if (block && editorRef.current) apply(editorRef.current, block);
            return true;
          }
          if (event.key === "Escape") {
            setSlash(null);
            return true;
          }
        }
        if (mod && event.key.toLowerCase() === "f") {
          event.preventDefault();
          m.openFind();
          return true;
        }
        if (mod && event.key.toLowerCase() === "k") {
          event.preventDefault();
          m.startLink();
          return true;
        }
        if (mod && event.altKey && event.code === "KeyM") {
          event.preventDefault();
          m.addComment();
          return true;
        }
        return false;
      },
    },
    extensions: [
      StarterKit.configure({ link: { autolink: true, openOnClick: false }, underline: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      CommentMark,
      HighlightMark,
      Look,
      Placeholder.configure({ placeholder: "Write, or type / for blocks" }),
    ],
    immediatelyRender: false,
    onBlur: ({ event }) => {
      const next = event.relatedTarget as Node | null;
      if (next && root.current?.contains(next) && !bubbleRef.current?.contains(next)) setBubble(null);
    },
    onSelectionUpdate: ({ editor: e }) => watch(e),
    onUpdate: ({ editor: e }) => {
      unsent.current.body = true;
      setSaved(false);
      setEdits((n) => n + 1);
      watch(e);
    },
  });
  const editorRef = React.useRef(editor);
  React.useLayoutEffect(() => {
    editorRef.current = editor;
  });

  /* ----- telling a host ----- */
  const hooks = React.useRef({ onChange, onTitleChange });
  React.useLayoutEffect(() => {
    hooks.current = { onChange, onTitleChange };
  });
  const send = React.useCallback(() => {
    const u = unsent.current;
    const e = editorRef.current;
    if (u.body && e && !e.isDestroyed) hooks.current.onChange?.(e.getHTML());
    if (u.title !== null) hooks.current.onTitleChange?.(u.title);
    unsent.current = { body: false, title: null };
  }, []);
  // Content set without an update event (restore, undo) is sent straight away.
  const sendBody = () => {
    unsent.current.body = true;
    send();
  };
  // Layout cleanup runs before Tiptap tears the editor down.
  React.useLayoutEffect(() => send, [send]);

  function watch(e: TiptapEditor) {
    const { $from, empty, from, to } = e.state.selection;
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    // The format bar follows a real text selection while the editor has focus.
    if (!empty && e.isFocused && !e.isActive("codeBlock") && e.state.doc.textBetween(from, to).trim()) {
      const start = e.view.coordsAtPos(from);
      const end = e.view.coordsAtPos(to);
      const mid = start.top === end.top ? (start.left + end.left) / 2 : start.left + 40;
      setBubble({ x: Math.min(Math.max(mid - box.left, 170), box.width - 170), y: Math.max(start.top - box.top - 46, 50) });
    } else {
      setBubble(null);
      setLinking(null);
    }
    const text = $from.parent.textContent;
    if (!empty || $from.parent.type.name !== "paragraph" || !text.startsWith("/") || $from.parentOffset !== text.length || text.includes(" ")) {
      setSlash(null);
      return;
    }
    const at = e.view.coordsAtPos($from.start());
    const query = text.slice(1);
    const height = Math.min(320, filterBlocks(query).length * 36 + 40);
    const below = at.bottom - box.top + 6;
    // Open upwards when the menu would run past the bottom of the editor.
    const y = below + height > box.height - 40 ? at.top - box.top - height - 6 : below;
    setSlash((prev) => {
      if (prev?.query !== query) setPick(0);
      return { query, x: Math.min(at.left - box.left, box.width - 264), y };
    });
  }

  // Save a moment after typing stops.
  React.useEffect(() => {
    if (saved || !edits) return;
    const id = setTimeout(() => {
      setSaved(true);
      send();
    }, 900);
    return () => clearTimeout(id);
  }, [saved, edits, send]);

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);

  const [state, setState] = React.useState<Outline>({ headings: [], picked: 0, words: 0 });
  React.useEffect(() => {
    if (!editor) return;
    const read = () => setState(outline(editor));
    read();
    editor.on("transaction", read);
    return () => {
      editor.off("transaction", read);
    };
  }, [editor]);

  /* ----- find and replace ----- */
  const hits = editor && find ? findAll(editor.state.doc, find.query) : [];

  const showHit = (query: string, index: number) => {
    if (!editor) return;
    const all = findAll(editor.state.doc, query);
    const i = all.length ? (index + all.length) % all.length : 0;
    const hit = all[i];
    const now = lookKey.getState(editor.state);
    let tr = editor.state.tr.setMeta(lookKey, { ...now, current: i, query });
    if (hit) tr = tr.setSelection(TextSelection.create(editor.state.doc, hit.from, hit.to)).scrollIntoView();
    editor.view.dispatch(tr);
    setFind((f) => (f ? { ...f, index: i, query } : f));
  };

  const openFind = () => {
    if (!editor) return;
    const { from, to, empty } = editor.state.selection;
    const picked = empty ? "" : editor.state.doc.textBetween(from, to).slice(0, 60);
    setFind((f) => ({ index: 0, query: picked || f?.query || "", replace: f?.replace ?? "", replacing: f?.replacing ?? false }));
    if (picked) showHit(picked, 0);
    requestAnimationFrame(() => findInput.current?.select());
  };

  const closeFind = () => {
    setFind(null);
    if (editor) {
      look(editor, { query: "" });
      editor.commands.focus();
    }
  };

  const replaceHits = (all: boolean) => {
    if (!editor || !find || hits.length === 0) return;
    const targets = all ? hits.toReversed() : [hits[find.index] ?? hits[0]];
    let tr = editor.state.tr;
    for (const h of targets) if (h) tr = tr.insertText(find.replace, h.from, h.to);
    editor.view.dispatch(tr);
    const count = targets.length;
    say(`Replaced ${count} ${count === 1 ? "match" : "matches"}`, () => editor.commands.undo());
    if (!all) showHit(find.query, find.index);
  };

  /* ----- links ----- */
  const startLink = () => {
    if (!editor || editor.state.selection.empty) return;
    setLinking((editor.getAttributes("link").href as string | undefined) ?? "");
  };
  const saveLink = (href: string) => {
    if (!editor) return;
    const url = href.trim();
    if (url) editor.chain().focus().extendMarkRange("link").setLink({ href: /^[a-z]+:/i.test(url) ? url : `https://${url}` }).run();
    else editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinking(null);
  };

  /* ----- comments ----- */
  const openThread = (id: string, select: boolean) => {
    setThread(id);
    setSide("comments");
    setSideOpened(true);
    const e = editorRef.current;
    if (!e) return;
    const first = threadRanges(e.state.doc, id)[0];
    const now = lookKey.getState(e.state);
    let tr = e.state.tr.setMeta(lookKey, { ...now, thread: id });
    if (select && first) tr = tr.setSelection(TextSelection.create(e.state.doc, first.from)).scrollIntoView();
    e.view.dispatch(tr);
  };

  const addComment = () => {
    if (!editor || editor.state.selection.empty) return;
    const id = `new-${++ids.current}`;
    editor.chain().setMark("comment", { id }).run();
    setComments((list) => [...list, { at: "now", author: me, id, replies: [], text: "" }]);
    setBubble(null);
    openThread(id, false);
  };

  const dropMarks = (id: string) => {
    if (!editor) return;
    let tr = editor.state.tr;
    for (const r of threadRanges(editor.state.doc, id)) if (r.mark) tr = tr.removeMark(r.from, r.to, r.mark);
    tr = tr.setMeta(lookKey, { ...lookKey.getState(editor.state), thread: null });
    editor.view.dispatch(tr);
  };

  const saveComment = (id: string, text: string) => {
    if (!text.trim()) return;
    const c = comments.find((x) => x.id === id);
    setComments((list) => list.map((x) => (x.id === id ? { ...x, text: text.trim() } : x)));
    if (c) onComment?.({ ...c, text: text.trim() });
  };

  const cancelComment = (id: string) => {
    dropMarks(id);
    setComments((list) => list.filter((c) => c.id !== id));
    setThread(null);
  };

  const reply = (id: string, text: string) => {
    if (!text.trim()) return;
    const r = { at: "now", author: me, text: text.trim() };
    setComments((list) => list.map((c) => (c.id === id ? { ...c, replies: [...c.replies, r] } : c)));
    onReply?.(id, r);
  };

  const resolve = (id: string) => {
    const html = editor?.getHTML();
    dropMarks(id);
    setComments((list) => list.map((c) => (c.id === id ? { ...c, resolved: true } : c)));
    setThread(null);
    onResolve?.(id, true);
    say("Comment resolved", () => {
      if (html) editor?.commands.setContent(html, { emitUpdate: false });
      setComments((list) => list.map((c) => (c.id === id ? { ...c, resolved: false } : c)));
      onResolve?.(id, false);
      if (html) sendBody();
    });
  };

  React.useLayoutEffect(() => {
    live.current = { addComment, matches, openFind, pick, slash, startLink };
  });

  /* ----- history ----- */
  const restore = (v: DocVersion) => {
    if (!editor) return;
    const before = editor.getHTML();
    const was = version;
    editor.commands.setContent(v.content, { emitUpdate: false });
    setVersion(v.id);
    onRestoreVersion?.(v.id);
    sendBody();
    say(`Restored the version from ${v.at}`, () => {
      editor.commands.setContent(before, { emitUpdate: false });
      setVersion(was);
      onRestoreVersion?.(was);
      sendBody();
    });
  };

  /* ----- sharing ----- */
  const copyLink = () => {
    navigator.clipboard?.writeText(`https://meridian.works/docs/${title.toLowerCase().replace(/\W+/g, "-")}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  const addPerson = () => {
    const name = invite.trim();
    if (!name || access.some((a) => a.name.toLowerCase() === name.toLowerCase())) return;
    shareWith([...access, { name, role: "Can view" }]);
    setInvite("");
  };
  const shareWith = (next: DocEditorProps["access"], link = linkShared) => {
    setAccess(next);
    setLinkShared(link);
    onAccessChange?.(next, link);
  };

  const copyMarkdown = () => {
    if (!editor) return;
    navigator.clipboard?.writeText(`# ${title}\n\n${toMarkdown(editor.getJSON())}`).catch(() => {});
    say("Copied as Markdown");
  };

  /* ----- keys outside the editor ----- */
  const onKeyDown = (event: React.KeyboardEvent) => {
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key === ".") {
      event.preventDefault();
      setFocusMode((f) => !f);
    } else if (mod && event.key.toLowerCase() === "f" && !find) {
      event.preventDefault();
      openFind();
    } else if (event.key === "Escape" && !typing(event.target) && focusMode) {
      setFocusMode(false);
    } else if (mod && event.shiftKey && event.key.toLowerCase() === "o" && !typing(event.target)) {
      event.preventDefault();
      toggleSide("outline");
    }
  };

  const toggleSide = (next: Side) => {
    setSideOpened(true);
    setSide((s) => (s === next ? null : next));
  };

  const jump = (pos: number) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos + 1).run();
    const dom = editor.view.nodeDOM(pos);
    if (dom instanceof HTMLElement) dom.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const open = comments.filter((c) => !c.resolved);
  const resolved = comments.filter((c) => c.resolved);
  const ordered = editor
    ? open.toSorted((a, b) => (threadRanges(editor.state.doc, a.id)[0]?.from ?? 0) - (threadRanges(editor.state.doc, b.id)[0]?.from ?? 0))
    : open;
  const quoteOf = (id: string) => (editor ? threadRanges(editor.state.doc, id).map((r) => editor.state.doc.textBetween(r.from, r.to)).join("") : "");
  const sideShown = side !== null && !focusMode;
  const minutes = Math.max(1, Math.round(state.words / 220));
  const current = editor ? TURN_INTO.find((b) => b.active(editor)) : undefined;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the editor's shortcuts work anywhere inside it
    <div
      className={cn("relative flex h-[38rem] overflow-hidden rounded-2xl border bg-background", className)}
      onKeyDown={onKeyDown}
      ref={root}
    >
      <div className="relative flex min-w-0 flex-1 flex-col" ref={wrap}>
        {/* Header */}
        <AnimatePresence initial={false}>
          {!focusMode && (
            <motion.header
              animate={{ height: 48, opacity: 1 }}
              className="flex shrink-0 items-center gap-2 overflow-hidden border-b px-3"
              exit={{ height: 0, opacity: 0 }}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <nav aria-label="Location" className="flex min-w-0 items-center gap-1 text-muted-foreground text-sm">
                {path.map((p) => (
                  <React.Fragment key={p}>
                    <span className="shrink-0 max-sm:hidden">{p}</span>
                    <ChevronRightIcon className="size-3 shrink-0 opacity-50 max-sm:hidden" variant="stroke" />
                  </React.Fragment>
                ))}
                <span className="truncate text-foreground" title={title}>
                  {title || "Untitled"}
                </span>
              </nav>
              <Menu>
                <MenuTrigger render={<Button className="shrink-0 gap-1.5 rounded-full px-2" size="xs" variant="outline" />}>
                  <span className={cn("size-1.5 rounded-full", STATUS_DOT[status])} />
                  <span className="max-sm:hidden">{status}</span>
                  <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
                </MenuTrigger>
                <MenuContent className="w-44">
                  <MenuRadioGroup
                    onValueChange={(v) => {
                      setStatus(v as DocStatus);
                      onStatusChange?.(v as DocStatus);
                      if (v === "Published") say("Published for Riverside members");
                    }}
                    value={status}
                  >
                    {(Object.keys(STATUS_DOT) as DocStatus[]).map((s) => (
                      <MenuRadioItem key={s} value={s}>
                        <span className={cn("size-1.5 rounded-full", STATUS_DOT[s])} />
                        {s}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                </MenuContent>
              </Menu>

              <div className="ml-auto flex shrink-0 items-center gap-1">
                <div aria-label={`Also here: ${viewers.join(", ")}`} className="mr-1.5 flex -space-x-1 max-sm:hidden" role="img">
                  {viewers.map((v) => (
                    <span className="relative rounded-full ring-2 ring-background" key={v} title={`${v} is viewing`}>
                      <GradientAvatar name={v} size="xs" />
                      <span className="absolute -right-px -bottom-px size-1.5 rounded-full bg-success ring-1 ring-background" />
                    </span>
                  ))}
                </div>
                <Button
                  aria-label="Comments"
                  aria-pressed={side === "comments"}
                  className="gap-1 tabular-nums"
                  onClick={() => toggleSide("comments")}
                  size="sm"
                  variant={side === "comments" ? "secondary" : "ghost"}
                >
                  <MessageSquareIcon className="size-3.5" />
                  {open.length > 0 && open.length}
                </Button>

                <Popover>
                  <PopoverTrigger render={<Button aria-label="Version history" size="icon-sm" variant="ghost" />}>
                    <HistoryIcon className="size-4" />
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-1.5">
                    <p className="px-2 pt-1 pb-2 font-medium text-sm">Version history</p>
                    <ol className="flex flex-col">
                      {versions.map((v) => {
                        const isCurrent = v.id === version;
                        return (
                          <li className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-accent/60" key={v.id}>
                            <GradientAvatar name={v.author} size="xs" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm">{v.at}</p>
                              <p className="truncate text-muted-foreground text-xs">{v.author}</p>
                            </div>
                            {isCurrent ? (
                              <span className="text-muted-foreground text-xs">Current</span>
                            ) : (
                              <Button className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100" onClick={() => restore(v)} size="xs" variant="outline">
                                Restore
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger render={<Button size="sm" />}>Share</PopoverTrigger>
                  <PopoverContent align="end" className="flex w-80 flex-col gap-3">
                    <form
                      className="flex gap-1.5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        addPerson();
                      }}
                    >
                      <input
                        aria-label="Invite someone"
                        className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        onChange={(event) => setInvite(event.target.value)}
                        placeholder="Name or email"
                        value={invite}
                      />
                      <Button disabled={!invite.trim()} size="sm" type="submit">
                        Invite
                      </Button>
                    </form>
                    <ul className="flex flex-col gap-0.5">
                      {access.map((a) => (
                        <li className="flex items-center gap-2.5 py-1" key={a.name}>
                          <GradientAvatar name={a.name} size="xs" />
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {a.name}
                            {a.name === me && <span className="text-muted-foreground"> (you)</span>}
                          </span>
                          {a.role === "Owner" ? (
                            <span className="px-2 text-muted-foreground text-xs">Owner</span>
                          ) : (
                            <Menu>
                              <MenuTrigger render={<Button className="gap-1 text-muted-foreground" size="xs" variant="ghost" />}>
                                {a.role}
                                <ChevronDownIcon className="size-3" variant="stroke" />
                              </MenuTrigger>
                              <MenuContent align="end" className="w-40">
                                <MenuRadioGroup onValueChange={(v) => shareWith(access.map((x) => (x.name === a.name ? { ...x, role: v as string } : x)))} value={a.role}>
                                  {["Can edit", "Can comment", "Can view"].map((r) => (
                                    <MenuRadioItem key={r} value={r}>
                                      {r}
                                    </MenuRadioItem>
                                  ))}
                                </MenuRadioGroup>
                                <MenuSeparator />
                                <MenuItem className="text-destructive" onSelect={() => shareWith(access.filter((x) => x.name !== a.name))}>
                                  Remove
                                </MenuItem>
                              </MenuContent>
                            </Menu>
                          )}
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-2 border-t pt-3">
                      <label className="flex min-w-0 flex-1 items-center gap-2 text-sm" htmlFor="doc-link-share">
                        <Switch checked={linkShared} id="doc-link-share" onCheckedChange={(on) => shareWith(access, on)} />
                        <span className="truncate">{linkShared ? "Anyone at Meridian Works" : "Only people invited"}</span>
                      </label>
                      <Button className="gap-1.5" onClick={copyLink} size="sm" variant="outline">
                        {copied ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <LinkIcon className="size-3.5" />}
                        {copied ? "Copied" : "Copy link"}
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>

                <Menu>
                  <MenuTrigger render={<Button aria-label="More" size="icon-sm" variant="ghost" />}>
                    <MoreHorizontalIcon className="size-4" />
                  </MenuTrigger>
                  <MenuContent align="end" className="w-52">
                    <MenuItem onSelect={openFind}>
                      <MenuItemIcon>
                        <SearchIcon />
                      </MenuItemIcon>
                      Find and replace
                      <Kbd className="ml-auto">⌘F</Kbd>
                    </MenuItem>
                    <MenuItem onSelect={() => toggleSide("outline")}>
                      <MenuItemIcon>
                        <PanelRightIcon />
                      </MenuItemIcon>
                      {side === "outline" ? "Hide outline" : "Show outline"}
                      <Kbd className="ml-auto">⌘⇧O</Kbd>
                    </MenuItem>
                    <MenuItem onSelect={() => setFocusMode(true)}>
                      <MenuItemIcon>
                        <FileTextIcon />
                      </MenuItemIcon>
                      Focus mode
                      <Kbd className="ml-auto">⌘.</Kbd>
                    </MenuItem>
                    <MenuSeparator />
                    <MenuGroup>
                      <MenuGroupLabel>Page</MenuGroupLabel>
                      <MenuCheckboxItem checked={wide} onCheckedChange={setWide} value="wide">
                        Full width
                      </MenuCheckboxItem>
                    </MenuGroup>
                    <MenuSeparator />
                    <MenuItem onSelect={copyMarkdown}>
                      <MenuItemIcon>
                        <CopyIcon />
                      </MenuItemIcon>
                      Copy as Markdown
                    </MenuItem>
                  </MenuContent>
                </Menu>
              </div>
            </motion.header>
          )}
        </AnimatePresence>

        {/* Find bar */}
        <AnimatePresence>
          {find && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-14 right-3 z-30 flex w-80 max-w-[calc(100%-1.5rem)] flex-col gap-1.5 rounded-xl border bg-popover p-1.5 shadow-lg"
              exit={{ opacity: 0, y: -4 }}
              initial={reduce ? false : { opacity: 0, y: -4 }}
              role="search"
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              <div className="flex items-center gap-1">
                <Button
                  aria-expanded={find.replacing}
                  aria-label="Replace"
                  onClick={() => setFind((f) => (f ? { ...f, replacing: !f.replacing } : f))}
                  size="icon-xs"
                  variant="ghost"
                >
                  <ChevronRightIcon className={cn("size-3 transition-transform", find.replacing && "rotate-90")} variant="stroke" />
                </Button>
                <input
                  aria-label="Find"
                  className="h-7 min-w-0 flex-1 rounded-md bg-muted px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  onChange={(event) => showHit(event.target.value, 0)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      showHit(find.query, find.index + (event.shiftKey ? -1 : 1));
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      closeFind();
                    }
                  }}
                  placeholder="Find"
                  ref={findInput}
                  value={find.query}
                />
                <span className="w-12 shrink-0 text-center font-mono text-muted-foreground text-xs tabular-nums">
                  {find.query ? (hits.length ? `${find.index + 1}/${hits.length}` : "0/0") : ""}
                </span>
                <Button aria-label="Previous match" disabled={hits.length === 0} onClick={() => showHit(find.query, find.index - 1)} size="icon-xs" variant="ghost">
                  <ChevronLeftIcon className="size-3 rotate-90" variant="stroke" />
                </Button>
                <Button aria-label="Next match" disabled={hits.length === 0} onClick={() => showHit(find.query, find.index + 1)} size="icon-xs" variant="ghost">
                  <ChevronRightIcon className="size-3 rotate-90" variant="stroke" />
                </Button>
                <Button aria-label="Close find" onClick={closeFind} size="icon-xs" variant="ghost">
                  <XIcon className="size-3" variant="stroke" />
                </Button>
              </div>
              {find.replacing && (
                <div className="flex items-center gap-1 pl-7">
                  <input
                    aria-label="Replace with"
                    className="h-7 min-w-0 flex-1 rounded-md bg-muted px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                    onChange={(event) => setFind((f) => (f ? { ...f, replace: event.target.value } : f))}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        replaceHits(event.metaKey || event.ctrlKey);
                      } else if (event.key === "Escape") closeFind();
                    }}
                    placeholder="Replace with"
                    value={find.replace}
                  />
                  <Button disabled={hits.length === 0} onClick={() => replaceHits(false)} size="xs" variant="outline">
                    Replace
                  </Button>
                  <Button disabled={hits.length === 0} onClick={() => replaceHits(true)} size="xs" variant="outline">
                    All
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Page */}
        <div
          className="relative min-h-0 flex-1 overflow-y-auto"
          onScroll={(event) => {
            const el = event.currentTarget;
            setSlash(null);
            setProgress(el.scrollHeight > el.clientHeight ? el.scrollTop / (el.scrollHeight - el.clientHeight) : 0);
            if (editor && bubble) watch(editor);
          }}
          ref={scroller}
        >
          <div className={cn("mx-auto px-6 py-8 transition-[max-width] duration-(--duration-base) ease-out sm:px-12", wide ? "max-w-none" : "max-w-[46rem]")}>
            <input
              aria-label="Title"
              className="mb-1 w-full bg-transparent font-semibold text-3xl tracking-tight outline-none placeholder:text-muted-foreground/50"
              onChange={(event) => {
                setTitle(event.target.value);
                unsent.current.title = event.target.value;
                setSaved(false);
                setEdits((n) => n + 1);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "ArrowDown") {
                  event.preventDefault();
                  editor?.commands.focus("start");
                }
              }}
              placeholder="Untitled"
              value={title}
            />
            <p className="mb-6 flex items-center gap-1.5 text-muted-foreground text-xs">
              <GradientAvatar name={me} size="xs" />
              {me} · edited {editedAt}
            </p>
            <EditorContent className="text-[0.95rem] leading-relaxed" editor={editor} />
            {editor?.isEmpty && (
              <div className="mt-6 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-muted-foreground text-xs">Start from</span>
                {TEMPLATES.map((t) => (
                  <Button
                    key={t.name}
                    onClick={() => {
                      editor.commands.setContent(t.html);
                      editor.commands.focus("start");
                    }}
                    size="xs"
                    variant="outline"
                  >
                    {t.name}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Status line */}
        {!focusMode && (
          <footer className="flex h-8 shrink-0 items-center gap-3 border-t px-3 text-muted-foreground text-xs">
            <span className="flex items-center gap-1.5">
              <span className={cn("size-1.5 rounded-full transition-colors", saved ? "bg-success" : "bg-status-amber")} />
              {saved ? "Saved" : "Saving"}
            </span>
            <span className="ml-auto font-mono tabular-nums">
              {state.picked > 0 ? `${state.picked} selected · ` : ""}
              {state.words} words · {minutes} min read
            </span>
          </footer>
        )}

        {/* Focus mode exit */}
        <AnimatePresence>
          {focusMode && (
            <motion.button
              animate={{ opacity: 1 }}
              className="absolute top-3 right-3 z-20 flex items-center gap-1.5 rounded-full border bg-popover px-2.5 py-1 text-muted-foreground text-xs shadow-sm hover:text-foreground"
              exit={{ opacity: 0 }}
              initial={reduce ? false : { opacity: 0 }}
              onClick={() => setFocusMode(false)}
              transition={{ duration: duration.fast }}
              type="button"
            >
              Exit focus <Kbd>Esc</Kbd>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Format bar */}
        <AnimatePresence>
          {bubble && editor && (
            <motion.div
              animate={{ opacity: 1, scale: 1 }}
              aria-label="Format"
              className="absolute z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-lg"
              exit={{ opacity: 0, scale: 0.97, transition: { duration: duration.fast } }}
              initial={reduce ? false : { opacity: 0, scale: 0.97 }}
              ref={bubbleRef}
              role="toolbar"
              style={{ left: bubble.x, top: bubble.y, transformOrigin: "50% 100%" }}
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {linking === null ? (
                <>
                  <Menu>
                    <MenuTrigger
                      onMouseDown={(event: React.MouseEvent) => event.preventDefault()}
                      render={<Button className="gap-1 px-2 text-muted-foreground" size="xs" variant="ghost" />}
                    >
                      {current?.name ?? "Text"}
                      <ChevronDownIcon className="size-3" variant="stroke" />
                    </MenuTrigger>
                    <MenuContent className="w-48">
                      {TURN_INTO.map((b) => (
                        <MenuItem key={b.id} onSelect={() => b.run(editor)}>
                          <MenuItemIcon>
                            <b.Icon />
                          </MenuItemIcon>
                          {b.name}
                          {b.active(editor) && <CheckIcon className="ml-auto size-3.5" variant="stroke" />}
                        </MenuItem>
                      ))}
                    </MenuContent>
                  </Menu>
                  <span className="mx-0.5 h-4 w-px bg-border" />
                  <FormatButton active={editor.isActive("bold")} keys="⌘B" label="Bold" onPress={() => editor.chain().focus().toggleBold().run()}>
                    <BoldIcon />
                  </FormatButton>
                  <FormatButton active={editor.isActive("italic")} keys="⌘I" label="Italic" onPress={() => editor.chain().focus().toggleItalic().run()}>
                    <ItalicIcon />
                  </FormatButton>
                  <FormatButton active={editor.isActive("strike")} keys="⌘⇧S" label="Strikethrough" onPress={() => editor.chain().focus().toggleStrike().run()}>
                    <StrikethroughIcon />
                  </FormatButton>
                  <FormatButton active={editor.isActive("code")} keys="⌘E" label="Inline code" onPress={() => editor.chain().focus().toggleCode().run()}>
                    <CodeXmlIcon />
                  </FormatButton>
                  <FormatButton active={editor.isActive("highlight")} keys="⌘⇧H" label="Highlight" onPress={() => editor.chain().focus().toggleMark("highlight").run()}>
                    <HighlighterIcon />
                  </FormatButton>
                  <FormatButton active={editor.isActive("link")} keys="⌘K" label="Link" onPress={startLink}>
                    <LinkIcon />
                  </FormatButton>
                  <span className="mx-0.5 h-4 w-px bg-border" />
                  <Button className="gap-1.5 px-2" onClick={addComment} onMouseDown={(event) => event.preventDefault()} size="xs" title="Comment ⌘⌥M" variant="ghost">
                    <MessageSquareDotIcon className="size-3.5" />
                    Comment
                  </Button>
                </>
              ) : (
                <form
                  className="flex items-center gap-1"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveLink(linking);
                  }}
                >
                  <LinkIcon className="mx-1 size-3.5 text-muted-foreground" />
                  <input
                    aria-label="Link address"
                    className="h-7 w-56 bg-transparent text-sm outline-none"
                    onChange={(event) => setLinking(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.preventDefault();
                        setLinking(null);
                        editor.commands.focus();
                      }
                    }}
                    placeholder="Paste or type a link"
                    ref={focusInput}
                    value={linking}
                  />
                  {editor.isActive("link") && (
                    <Button onClick={() => saveLink("")} size="xs" variant="ghost">
                      Remove
                    </Button>
                  )}
                  <Button size="xs" type="submit">
                    Save
                  </Button>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Slash menu */}
        <AnimatePresence>
          {slash && matches.length > 0 && editor && (
            <motion.div
              animate={{ opacity: 1, scale: 1, y: 0 }}
              aria-label="Blocks"
              className="absolute z-30 max-h-80 w-64 overflow-y-auto rounded-xl border bg-popover p-1 shadow-lg"
              exit={{ opacity: 0, scale: 0.98, transition: { duration: duration.fast } }}
              initial={reduce ? false : { opacity: 0, scale: 0.98, y: -4 }}
              role="listbox"
              style={{ left: slash.x, top: slash.y, transformOrigin: "0 0" }}
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {matches.map((b, i) => (
                <React.Fragment key={b.id}>
                  {(i === 0 || matches[i - 1]?.group !== b.group) && <p className="px-2 pt-1.5 pb-1 text-muted-foreground text-xs">{b.group}</p>}
                  <button
                    aria-selected={i === pick}
                    className={cn("flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm", i === pick ? "bg-accent" : "hover:bg-accent/60")}
                    onClick={() => apply(editor, b)}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setPick(i)}
                    role="option"
                    type="button"
                  >
                    <span className="grid size-5 place-items-center rounded-md border bg-background text-muted-foreground">
                      <b.Icon className="size-3.5" />
                    </span>
                    {b.name}
                    {b.hint && <span className="ml-auto font-mono text-muted-foreground text-xs">{b.hint}</span>}
                  </button>
                </React.Fragment>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notice */}
        <AnimatePresence>
          {notice && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-11 left-3 z-30 flex items-center gap-3 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
              exit={{ opacity: 0, y: 6 }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key={notice.id}
              role="status"
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              <span className="max-w-72 truncate">{notice.text}</span>
              {notice.undo && (
                <button
                  className="focus-ring rounded-sm font-medium text-primary hover:underline"
                  onClick={() => {
                    notice.undo?.();
                    setNotice(null);
                  }}
                  type="button"
                >
                  Undo
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Side panel */}
      <AnimatePresence initial={false}>
        {sideShown && (
          <motion.aside
            animate={{ opacity: 1, width: "18rem" }}
            aria-label={side === "outline" ? "Outline" : "Comments"}
            className={cn(
              "flex shrink-0 flex-col overflow-hidden border-l bg-sunken max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-40 max-md:shadow-xl",
              !sideOpened && "max-md:hidden",
            )}
            exit={{ opacity: 0, width: 0 }}
            initial={reduce ? false : { opacity: 0, width: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex w-[18rem] flex-1 flex-col overflow-hidden">
              <div className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
                <SegmentedControl onValueChange={(v) => v && setSide(v as Side)} value={side}>
                  <SegmentedControlItem size="sm" value="outline">
                    Outline
                  </SegmentedControlItem>
                  <SegmentedControlItem size="sm" value="comments">
                    Comments{open.length > 0 && <span className="ml-1 text-muted-foreground tabular-nums">{open.length}</span>}
                  </SegmentedControlItem>
                </SegmentedControl>
                <Button aria-label="Close panel" className="ml-auto" onClick={() => setSide(null)} size="icon-xs" variant="ghost">
                  <XIcon className="size-3" variant="stroke" />
                </Button>
              </div>

              <ContentSwap className="flex min-h-0 flex-1 flex-col" id={side ?? "none"}>
              {side === "outline" ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="h-0.5 shrink-0 bg-border/60">
                    <div className="h-full origin-left bg-primary transition-transform duration-(--duration-fast)" style={{ transform: `scaleX(${progress})` }} />
                  </div>
                  <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
                    {state.headings.length === 0 && <p className="px-2 py-6 text-center text-muted-foreground text-sm">Headings you add show up here.</p>}
                    {state.headings.map((h) => (
                      <button
                        className={cn(
                          "focus-ring truncate rounded-md px-2 py-1 text-left text-sm transition-colors",
                          h.level === 2 && "pl-4",
                          h.level === 3 && "pl-7 text-xs",
                          state.current === h.pos ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                        )}
                        key={h.pos}
                        onClick={() => jump(h.pos)}
                        title={h.text}
                        type="button"
                      >
                        {h.text || "Untitled heading"}
                      </button>
                    ))}
                  </nav>
                </div>
              ) : (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
                  {ordered.length === 0 && (
                    <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
                      <CheckIcon className="size-5 text-success" variant="stroke" />
                      <p className="text-sm">No open comments</p>
                      <p className="text-muted-foreground text-xs">
                        Select text and press <Kbd>⌘⌥M</Kbd>
                      </p>
                    </div>
                  )}
                  {ordered.map((c) => (
                    <Thread
                      active={thread === c.id}
                      comment={c}
                      key={c.id}
                      me={me}
                      onCancel={() => cancelComment(c.id)}
                      onOpen={() => openThread(c.id, true)}
                      onReply={(text) => reply(c.id, text)}
                      onResolve={() => resolve(c.id)}
                      onSave={(text) => saveComment(c.id, text)}
                      quote={quoteOf(c.id)}
                      reduce={!!reduce}
                    />
                  ))}
                  {resolved.length > 0 && (
                    <label className="mt-auto flex items-center gap-2 px-1 pt-2 text-muted-foreground text-xs" htmlFor="doc-show-resolved">
                      <Switch checked={showResolved} id="doc-show-resolved" onCheckedChange={setShowResolved} />
                      Show resolved ({resolved.length})
                    </label>
                  )}
                  {showResolved &&
                    resolved.map((c) => (
                      <div className="rounded-lg border border-dashed p-2.5 text-muted-foreground text-sm" key={c.id}>
                        <p className="mb-1 flex items-center gap-1.5 text-xs">
                          <CheckIcon className="size-3 text-success" variant="stroke" /> {c.author}
                        </p>
                        <p className="line-clamp-2">{c.text}</p>
                      </div>
                    ))}
                </div>
              )}
              </ContentSwap>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

const focusInput = (el: HTMLInputElement | null) => el?.focus();

function FormatButton({ active, label, keys, onPress, children }: { active: boolean; label: string; keys: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Button
      aria-label={label}
      aria-pressed={active}
      className={cn("[&_svg]:size-3.5", active ? "bg-accent text-foreground" : "text-muted-foreground")}
      onClick={onPress}
      onMouseDown={(event) => event.preventDefault()}
      size="icon-xs"
      title={`${label} ${keys}`}
      variant="ghost"
    >
      {children}
    </Button>
  );
}

function Thread({
  comment,
  quote,
  active,
  me,
  reduce,
  onOpen,
  onSave,
  onCancel,
  onReply,
  onResolve,
}: {
  comment: DocComment;
  quote: string;
  active: boolean;
  me: string;
  reduce: boolean;
  onOpen: () => void;
  onSave: (text: string) => void;
  onCancel: () => void;
  onReply: (text: string) => void;
  onResolve: () => void;
}) {
  const [text, setText] = React.useState("");
  const draft = comment.text === "";
  const send = () => {
    if (draft) onSave(text);
    else onReply(text);
    setText("");
  };
  const focusEnd = React.useCallback((el: HTMLTextAreaElement | null) => {
    el?.focus();
  }, []);

  return (
    <motion.article
      animate={{ opacity: 1, y: 0 }}
      className={cn("group rounded-lg border bg-background p-2.5 text-sm transition-shadow", active ? "border-status-amber/60 shadow-sm" : "cursor-pointer hover:border-border-strong")}
      initial={reduce ? false : { opacity: 0, y: 4 }}
      layout={reduce ? false : "position"}
      onClick={() => !active && onOpen()}
      transition={{ duration: duration.fast, ease: ease.out }}
    >
      {quote && <p className="mb-2 truncate border-status-amber border-l-2 pl-2 text-muted-foreground text-xs">{quote}</p>}
      {!draft && (
        <>
          <header className="mb-1 flex items-center gap-1.5">
            <GradientAvatar name={comment.author} size="xs" />
            <span className="truncate font-medium text-xs">{comment.author}</span>
            <span className="text-muted-foreground text-xs">{comment.at}</span>
            <Button
              aria-label="Resolve"
              className="ml-auto opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[active=true]:opacity-100"
              data-active={active}
              onClick={(event) => {
                event.stopPropagation();
                onResolve();
              }}
              size="icon-xs"
              title="Resolve"
              variant="ghost"
            >
              <CheckIcon className="size-3.5" variant="stroke" />
            </Button>
          </header>
          <p className="text-pretty">{comment.text}</p>
          {comment.replies.map((r) => (
            <div className="mt-2 border-t pt-2" key={`${r.author}-${r.text}`}>
              <p className="mb-0.5 flex items-center gap-1.5 text-xs">
                <GradientAvatar name={r.author} size="xs" />
                <span className="font-medium">{r.author}</span>
                <span className="text-muted-foreground">{r.at}</span>
              </p>
              <p className="text-pretty">{r.text}</p>
            </div>
          ))}
          {!active && comment.replies.length === 0 && <p className="mt-1 text-muted-foreground text-xs opacity-0 transition-opacity group-hover:opacity-100">Reply</p>}
        </>
      )}
      {(active || draft) && (
        <div className={cn("flex flex-col gap-1.5", !draft && "mt-2 border-t pt-2")}>
          {draft && (
            <p className="flex items-center gap-1.5 text-xs">
              <GradientAvatar name={me} size="xs" />
              <span className="font-medium">{me}</span>
            </p>
          )}
          <Textarea
            aria-label={draft ? "Comment" : "Reply"}
            className="min-h-14 resize-none text-sm"
            onChange={(event) => setText(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                send();
              } else if (event.key === "Escape" && draft) {
                event.preventDefault();
                onCancel();
              }
            }}
            placeholder={draft ? "Add a comment" : "Reply"}
            ref={draft ? focusEnd : undefined}
            value={text}
          />
          <div className="flex items-center justify-end gap-1.5">
            {draft && (
              <Button
                onClick={(event) => {
                  event.stopPropagation();
                  onCancel();
                }}
                size="xs"
                variant="ghost"
              >
                Cancel
              </Button>
            )}
            <Button
              disabled={!text.trim()}
              onClick={(event) => {
                event.stopPropagation();
                send();
              }}
              size="xs"
              variant="secondary"
            >
              {draft ? "Comment" : "Reply"}
            </Button>
          </div>
        </div>
      )}
    </motion.article>
  );
}
