"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { XIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Splits pasted or typed text into entries: commas, semicolons, new lines and tabs. */
const SEPARATORS = /[,;\n\t]+/;
const NONE: string[] = [];

export interface TagInputProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Returns a short reason when an entry can't be used, or nothing when it can. */
  validate?: (entry: string) => string | undefined;
  /** Stops adding past this many entries. */
  max?: number;
  placeholder?: string;
  "aria-label"?: string;
  id?: string;
  className?: string;
}

/**
 * A field that turns text into removable tags: guests, recipients, labels.
 *
 * Paste a whole list (from a spreadsheet or an email) and every entry is
 * checked on its own. Good ones become tags; ones that fail `validate` land
 * as red tags with a nudge, and a click puts them back in the input to fix.
 * Backspace on an empty input marks the last tag, a second press removes it.
 */
export function TagInput({
  value,
  defaultValue = NONE,
  onValueChange,
  validate,
  max,
  placeholder = "Add and press Enter",
  "aria-label": ariaLabel,
  id,
  className,
}: TagInputProps) {
  const [tags, setTags] = useControllableState({ defaultValue, onChange: onValueChange, value });
  const [draft, setDraft] = React.useState("");
  const [marked, setMarked] = React.useState(false);
  const [refused, setRefused] = React.useState(0);
  const [announcement, setAnnouncement] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const full = max !== undefined && tags.length >= max;

  /* Replays the nudge in place: re-keying the field would remount the input and drop focus. */
  const refuse = () => {
    setRefused((n) => n + 1);
    const field = fieldRef.current;
    if (!field) return;
    field.style.animation = "none";
    field.getBoundingClientRect();
    field.style.animation = "";
  };

  const add = (text: string) => {
    const entries = text
      .split(SEPARATORS)
      .map((entry) => entry.trim())
      .filter(Boolean);
    if (entries.length === 0) return;
    const next = [...tags];
    let added = 0;
    let bad = 0;
    for (const entry of entries) {
      if (max !== undefined && next.length >= max) break;
      if (next.some((tag) => tag.toLowerCase() === entry.toLowerCase())) continue;
      next.push(entry);
      added += 1;
      if (validate?.(entry)) bad += 1;
    }
    if (added === 0) {
      refuse();
      return;
    }
    setTags(next);
    setDraft("");
    setMarked(false);
    setAnnouncement(bad > 0 ? `${added} added, ${bad} to fix` : `${added} added`);
  };

  const remove = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
    setMarked(false);
    inputRef.current?.focus();
  };

  const edit = (index: number) => {
    setDraft(tags[index]);
    remove(index);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      if (!draft.trim()) return;
      event.preventDefault();
      if (full) refuse();
      else add(draft);
      return;
    }
    if (event.key === "Backspace" && draft === "" && tags.length > 0) {
      event.preventDefault();
      if (marked) remove(tags.length - 1);
      else setMarked(true);
      return;
    }
    if (event.key === "Escape") setMarked(false);
  };

  const onPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!SEPARATORS.test(text)) return;
    event.preventDefault();
    add(draft + text);
  };

  const problems = tags.filter((tag) => validate?.(tag)).length;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {/* Clicking the field's padding focuses the input; the input itself takes the keys. */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className={cn(
          "field-control flex min-h-7 w-full cursor-text flex-wrap items-center gap-1 px-1 py-1",
          refused > 0 && "animate-nudge motion-reduce:animate-none",
        )}
        onClick={(event) => {
          if (event.target === event.currentTarget) inputRef.current?.focus();
        }}
        ref={fieldRef}
      >
        <ul className="contents" aria-label={ariaLabel ? `${ariaLabel}, added` : "Added"}>
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((tag, index) => {
              const problem = validate?.(tag);
              const last = index === tags.length - 1;
              return (
                <motion.li
                  animate={{ opacity: 1, scale: 1 }}
                  className={cn(
                    "flex h-5 max-w-full items-center rounded-sm border text-xs",
                    problem
                      ? "animate-nudge border-destructive/40 bg-destructive/8 text-destructive-foreground motion-reduce:animate-none"
                      : "border-border bg-secondary text-secondary-foreground",
                    last && marked && "ring-2 ring-ring/40",
                  )}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                  initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                  key={tag}
                  layout={!reduce}
                  transition={spring.snappy}
                >
                  {problem ? (
                    <button
                      className="focus-ring h-full truncate rounded-s-sm ps-1.5 pe-1 underline decoration-dotted underline-offset-2"
                      onClick={() => edit(index)}
                      title={`${problem}. Click to edit.`}
                      type="button"
                    >
                      {tag}
                    </button>
                  ) : (
                    <span className="truncate ps-1.5 pe-1">{tag}</span>
                  )}
                  <button
                    aria-label={`Remove ${tag}`}
                    className="focus-ring flex h-full w-4.5 shrink-0 items-center justify-center rounded-e-sm opacity-60 transition-opacity duration-(--duration-fast) hover:opacity-100"
                    onClick={() => remove(index)}
                    type="button"
                  >
                    <XIcon className="size-3" variant="stroke" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        <input
          aria-label={ariaLabel}
          className="h-5 min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
          disabled={full && draft === ""}
          id={id}
          onBlur={() => setMarked(false)}
          onChange={(event) => {
            setDraft(event.target.value);
            setMarked(false);
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={full ? `${max} is the most` : placeholder}
          ref={inputRef}
          value={draft}
        />
      </div>
      <p className="flex justify-between gap-3 text-muted-foreground text-xs">
        <span className={cn(problems > 0 && "text-destructive-foreground")}>
          {problems > 0 ? `${problems} to fix: click one to edit it` : "Paste a list to add many at once"}
        </span>
        {max !== undefined && (
          <span className="tabular-nums">
            {tags.length}/{max}
          </span>
        )}
      </p>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
