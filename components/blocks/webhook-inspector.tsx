"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCwIcon, Undo2Icon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export interface Delivery {
  id: string;
  event: string;
  status: number;
  at: string;
  ms: number;
  payload: Json;
  /** Set on deliveries made with Replay. */
  replayOf?: string;
}

export interface WebhookInspectorProps {
  endpoint: string;
  deliveries: Delivery[];
  /** Send a payload again. Resolves with the new delivery. */
  onReplay: (from: Delivery, payload: Json) => Promise<Delivery>;
  className?: string;
}

const okay = (status: number) => status >= 200 && status < 300;

function setAt(value: Json, path: (string | number)[], next: Json): Json {
  if (!path.length) return next;
  const [head, ...rest] = path;
  if (Array.isArray(value)) return value.map((v, i) => (i === head ? setAt(v, rest, next) : v));
  if (value && typeof value === "object") return { ...value, [head]: setAt((value as Record<string, Json>)[head], rest, next) };
  return value;
}

/** Read typed text back as the kind of value it replaced. */
function parseLike(text: string, was: Json): Json {
  if (typeof was === "number") return Number.isFinite(Number(text)) ? Number(text) : text;
  if (typeof was === "boolean") return text === "true";
  if (was === null && text === "null") return null;
  return text;
}

/**
 * Webhook deliveries you can rework and send again. Pick a delivery to
 * read its payload; click any value to change it, and edited values are
 * marked against the original. Replay sends your version, and the new
 * delivery lands at the top, linked to the one it came from.
 */
export function WebhookInspector({ endpoint, deliveries: initial, onReplay, className }: WebhookInspectorProps) {
  const [deliveries, setDeliveries] = React.useState(initial);
  const [current, setCurrent] = React.useState(initial[0]?.id);
  const [draft, setDraft] = React.useState<Json | null>(null);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const reduce = useReducedMotion();
  const picked = deliveries.find((d) => d.id === current) ?? deliveries[0];
  const shown = draft ?? picked?.payload ?? null;
  const changes = (() => {
    const out = new Set<string>();
    const walk = (a: Json, b: Json, path: string) => {
      if (a && b && typeof a === "object" && typeof b === "object") {
        for (const key of Object.keys(b)) walk((a as Record<string, Json>)[key], (b as Record<string, Json>)[key], `${path}.${key}`);
      } else if (a !== b) out.add(path);
    };
    if (draft && picked) walk(picked.payload, draft, "");
    return out;
  })();

  const pick = (id: string) => {
    setCurrent(id);
    setDraft(null);
    setEditing(null);
  };

  const replay = async () => {
    if (!picked || !shown) return;
    setSending(true);
    const made = await onReplay(picked, shown);
    setSending(false);
    setDeliveries((all) => [made, ...all]);
    pick(made.id);
  };

  const node = (value: Json, path: (string | number)[], depth: number): React.ReactNode => {
    const key = `.${path.join(".")}`;
    if (value && typeof value === "object") {
      const entries = Array.isArray(value) ? value.map((v, i) => [i, v] as const) : Object.entries(value);
      return (
        <div className="flex flex-col">
          {entries.map(([k, v]) => (
            <div className="flex items-start gap-1.5" key={String(k)} style={{ paddingLeft: depth * 14 }}>
              <span className="shrink-0 text-muted-foreground">{Array.isArray(value) ? `${k}` : `"${k}"`}:</span>
              {v && typeof v === "object" ? <div className="min-w-0 flex-1">{node(v, [...path, k], 1)}</div> : node(v, [...path, k], depth)}
            </div>
          ))}
        </div>
      );
    }
    const edited = changes.has(key);
    if (editing === key) {
      return (
        <input
          aria-label={`Edit ${path.join(".")}`}
          className="min-w-0 flex-1 rounded bg-background px-1 outline-none ring-1 ring-chart-1"
          defaultValue={String(value)}
          onBlur={(event) => {
            setDraft(setAt(shown, path, parseLike(event.target.value, value)));
            setEditing(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") setEditing(null);
          }}
          // Focus the field as it opens, in place of the value just clicked.
          ref={(el) => el?.focus()}
        />
      );
    }
    return (
      <button
        className={cn(
          "min-w-0 break-all rounded px-0.5 text-left transition-colors hover:bg-muted",
          typeof value === "string" ? "text-chart-2" : typeof value === "number" ? "text-chart-3" : "text-chart-1",
          edited && "bg-warning/15 ring-1 ring-warning/50",
        )}
        onClick={() => setEditing(key)}
        title="Click to change before replaying"
        type="button"
      >
        {typeof value === "string" ? `"${value}"` : String(value)}
      </button>
    );
  };

  return (
    <div className={cn("grid overflow-hidden rounded-xl border bg-card md:grid-cols-[15rem_1fr]", className)}>
      <div className="flex flex-col border-b md:border-r md:border-b-0">
        <div className="border-b px-3 py-2">
          <p className="font-medium text-sm">Deliveries</p>
          <p className="truncate font-mono text-2xs text-muted-foreground" title={endpoint}>
            {endpoint}
          </p>
        </div>
        <ul className="flex max-h-80 flex-col overflow-y-auto p-1">
          <AnimatePresence initial={false}>
            {deliveries.map((d) => (
              <motion.li
                animate={{ height: "auto", opacity: 1 }}
                initial={{ height: 0, opacity: 0 }}
                key={d.id}
                transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }}
              >
                <button
                  aria-current={d.id === picked?.id}
                  className={cn(
                    // An inset ring: the row's height animation clips anything drawn outside it.
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
                    d.id === picked?.id ? "bg-muted" : "hover:bg-muted/60",
                  )}
                  onClick={() => pick(d.id)}
                  type="button"
                >
                  <span className={cn("shrink-0 rounded px-1 font-mono tabular-nums", okay(d.status) ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>
                    {d.status}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {d.event}
                    {d.replayOf && <span className="text-muted-foreground"> · replay</span>}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{d.at}</span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-mono text-xs" title={picked?.event}>
              {picked?.event}
            </span>
            <span className="text-2xs text-muted-foreground">
              {picked && `${picked.status} in ${picked.ms} ms`}
              {changes.size > 0 && <span className="text-warning"> · {changes.size} changed</span>}
            </span>
          </div>
          <div className="flex gap-1.5">
            {draft && (
              <Button aria-label="Undo changes" onClick={() => setDraft(null)} size="icon" variant="ghost">
                <Undo2Icon variant="stroke" />
              </Button>
            )}
            <Button disabled={sending} onClick={replay} size="sm" variant={draft ? "default" : "outline"}>
              <RotateCwIcon className={cn(sending && "animate-spin")} variant="stroke" />
              {draft ? "Replay edited" : "Replay"}
            </Button>
          </div>
        </div>
        <div className="max-h-80 overflow-auto p-3 font-mono text-xs leading-6">{shown !== null && node(shown, [], 0)}</div>
      </div>
    </div>
  );
}
