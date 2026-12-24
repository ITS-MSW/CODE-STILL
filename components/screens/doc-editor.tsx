"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, type Editor as TiptapEditor, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { Kbd } from "@/components/base/kbd";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface DocEditorProps {
  title: string;
  /** Starting content as HTML. */
  content: string;
  author: string;
  editedAt: string;
  className?: string;
}

interface Block {
  id: string;
  name: string;
  hint: string;
  keys: string[];
  run: (editor: TiptapEditor) => void;
}

const BLOCKS: Block[] = [
  { hint: "Plain text", id: "p", keys: ["text", "paragraph"], name: "Text", run: (e) => e.chain().setParagraph().run() },
  { hint: "Big section heading", id: "h1", keys: ["heading", "title"], name: "Heading 1", run: (e) => e.chain().setHeading({ level: 1 }).run() },
  { hint: "Medium heading", id: "h2", keys: ["heading", "subtitle"], name: "Heading 2", run: (e) => e.chain().setHeading({ level: 2 }).run() },
  { hint: "Small heading", id: "h3", keys: ["heading"], name: "Heading 3", run: (e) => e.chain().setHeading({ level: 3 }).run() },
  { hint: "A simple list", id: "ul", keys: ["bullet", "list"], name: "Bulleted list", run: (e) => e.chain().toggleBulletList().run() },
  { hint: "Steps in order", id: "ol", keys: ["number", "list", "steps"], name: "Numbered list", run: (e) => e.chain().toggleOrderedList().run() },
  { hint: "Set a passage apart", id: "quote", keys: ["quote", "callout"], name: "Quote", run: (e) => e.chain().toggleBlockquote().run() },
  { hint: "Monospaced block", id: "code", keys: ["code", "snippet"], name: "Code", run: (e) => e.chain().toggleCodeBlock().run() },
  { hint: "A line between sections", id: "hr", keys: ["divider", "line", "rule"], name: "Divider", run: (e) => e.chain().setHorizontalRule().run() },
];

const PROSE =
  "outline-none [&_blockquote]:border-primary/50 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em] [&_h1]:mt-6 [&_h1]:font-semibold [&_h1]:text-2xl [&_h1]:tracking-tight [&_h2]:mt-5 [&_h2]:font-semibold [&_h2]:text-lg [&_h3]:mt-4 [&_h3]:font-medium [&_hr]:my-6 [&_hr]:border-border [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p.is-empty::before]:pointer-events-none [&_p.is-empty::before]:float-left [&_p.is-empty::before]:h-0 [&_p.is-empty::before]:text-muted-foreground/60 [&_p.is-empty::before]:content-[attr(data-placeholder)] [&_p]:my-2 [&_pre]:my-3 [&_pre]:rounded-lg [&_pre]:bg-code [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul]:list-disc [&_ul]:pl-5 [&>*:first-child]:mt-0";

/**
 * A document editor for house rules, guides and handbooks. Type / on an
 * empty line to pick a block, and the outline on the side follows your
 * headings as you write. Built on Tiptap.
 */
export function DocEditor(props: DocEditorProps) {
  // Tiptap creates ids with Math.random, so the editor only renders in the browser.
  const client = React.useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!client) return <div aria-busy className={cn("h-[34rem] rounded-2xl border bg-background", props.className)} />;
  return <Editor {...props} />;
}

const noop = () => () => {};

interface Outline {
  headings: { level: number; pos: number; text: string }[];
  words: number;
  current?: number;
}

function outline(e: TiptapEditor): Outline {
  const headings: Outline["headings"] = [];
  e.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading") headings.push({ level: node.attrs.level as number, pos, text: node.textContent });
  });
  const words = e.state.doc.textContent.trim().split(/\s+/).filter(Boolean).length;
  const { from } = e.state.selection;
  return { current: headings.findLast((h) => h.pos <= from)?.pos, headings, words };
}

function Editor({ title: initialTitle, content, author, editedAt, className }: DocEditorProps) {
  const [title, setTitle] = React.useState(initialTitle);
  const [slash, setSlash] = React.useState<{ query: string; x: number; y: number } | null>(null);
  const [pick, setPick] = React.useState(0);
  const [saved, setSaved] = React.useState(true);
  const wrap = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const matches = slash ? BLOCKS.filter((b) => [b.name.toLowerCase(), ...b.keys].some((k) => k.startsWith(slash.query.toLowerCase()))) : [];
  // The editor's key handler is created once, so it reads the menu through a ref.
  const menu = React.useRef({ matches, pick, slash });
  React.useLayoutEffect(() => {
    menu.current = { matches, pick, slash };
  });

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
      handleKeyDown: (_view, event) => {
        const m = menu.current;
        if (!m.slash || m.matches.length === 0) return false;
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
        return false;
      },
    },
    extensions: [StarterKit.configure({ link: false, underline: false }), Placeholder.configure({ placeholder: "Write, or type / for blocks" })],
    immediatelyRender: false,
    onSelectionUpdate: ({ editor: e }) => watch(e),
    onUpdate: ({ editor: e }) => {
      setSaved(false);
      watch(e);
    },
  });
  const editorRef = React.useRef(editor);
  React.useLayoutEffect(() => {
    editorRef.current = editor;
  });

  function watch(e: TiptapEditor) {
    const { $from, empty } = e.state.selection;
    const text = $from.parent.textContent;
    if (!empty || $from.parent.type.name !== "paragraph" || !text.startsWith("/") || $from.parentOffset !== text.length || text.includes(" ")) {
      setSlash(null);
      return;
    }
    const at = e.view.coordsAtPos($from.start());
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const query = text.slice(1);
    const count = BLOCKS.filter((b) => [b.name.toLowerCase(), ...b.keys].some((k) => k.startsWith(query.toLowerCase()))).length;
    const height = Math.min(288, count * 48 + 8);
    const below = at.bottom - box.top + 6;
    // Open upwards when the menu would run past the bottom of the editor.
    const y = below + height > box.height ? at.top - box.top - height - 6 : below;
    setSlash((prev) => {
      if (prev?.query !== query) setPick(0);
      return { query, x: at.left - box.left, y };
    });
  }

  // Pretend to save a moment after typing stops.
  React.useEffect(() => {
    if (saved) return;
    const id = setTimeout(() => setSaved(true), 900);
    return () => clearTimeout(id);
  }, [saved]);

  const [state, setState] = React.useState<Outline>({ headings: [], words: 0 });
  React.useEffect(() => {
    if (!editor) return;
    const read = () => setState(outline(editor));
    read();
    editor.on("transaction", read);
    return () => {
      editor.off("transaction", read);
    };
  }, [editor]);

  const jump = (pos: number) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos + 1).run();
    const dom = editor.view.nodeDOM(pos);
    if (dom instanceof HTMLElement) dom.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className={cn("grid h-[34rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[1fr_13rem]", className)}>
      <div className="relative flex min-h-0 flex-col" ref={wrap}>
        <header className="flex h-11 shrink-0 items-center gap-2 border-b px-4 text-muted-foreground text-xs">
          <GradientAvatar name={author} size="xs" />
          <span>
            {author} · {editedAt}
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <span className={cn("size-1.5 rounded-full transition-colors", saved ? "bg-success" : "bg-status-amber")} />
            {saved ? "Saved" : "Saving"}
          </span>
          <span className="font-mono tabular-nums">{state.words} words</span>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-10" onScroll={() => setSlash(null)}>
          <input
            aria-label="Title"
            className="mb-4 w-full bg-transparent font-semibold text-3xl tracking-tight outline-none placeholder:text-muted-foreground/50"
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                editor?.commands.focus("start");
              }
            }}
            placeholder="Untitled"
            value={title}
          />
          <EditorContent className="text-[0.95rem] leading-relaxed" editor={editor} />
        </div>
        <AnimatePresence>
          {slash && matches.length > 0 && editor && (
            <motion.ul
              animate={{ opacity: 1, scale: 1, y: 0 }}
              aria-label="Blocks"
              className="absolute z-20 max-h-72 w-60 overflow-y-auto rounded-xl border bg-popover p-1 shadow-lg"
              exit={{ opacity: 0, scale: 0.98 }}
              initial={reduce ? false : { opacity: 0, scale: 0.98, y: -4 }}
              style={{ left: slash.x, top: slash.y }}
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {matches.map((b, i) => (
                <li key={b.id}>
                  <button
                    className={cn("flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left", i === pick ? "bg-accent" : "hover:bg-accent/60")}
                    onClick={() => apply(editor, b)}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setPick(i)}
                    type="button"
                  >
                    <span className="text-sm">{b.name}</span>
                    <span className="text-muted-foreground text-xs">{b.hint}</span>
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
      <aside aria-label="Outline" className="flex flex-col gap-0.5 border-l bg-sunken p-3 max-md:hidden">
        <p className="mb-1 flex items-center justify-between px-2 text-muted-foreground text-xs">
          Outline <Kbd>/</Kbd>
        </p>
        {state.headings.map((h) => (
          <button
            className={cn(
              "focus-ring truncate rounded-md px-2 py-1 text-left text-sm transition-colors",
              h.level === 2 && "pl-4",
              h.level === 3 && "pl-6 text-xs",
              state.current === h.pos ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
            key={h.pos}
            onClick={() => jump(h.pos)}
            type="button"
          >
            {h.text || "Untitled heading"}
          </button>
        ))}
      </aside>
    </div>
  );
}
