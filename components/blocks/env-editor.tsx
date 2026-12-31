"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ClipboardPasteIcon, EyeIcon, Trash2Icon, TriangleAlertIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const ENVIRONMENTS = ["Development", "Preview", "Production"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

export interface EnvVar {
  key: string;
  value: string;
  secret: boolean;
  in: Environment[];
}

export interface EnvEditorProps {
  defaultValue: EnvVar[];
  onChange?: (vars: EnvVar[]) => void;
  className?: string;
}

const mask = (value: string) => "•".repeat(Math.min(18, Math.max(8, value.length)));
const SECRETISH = /(SECRET|TOKEN|KEY|PASSWORD|PRIVATE)/;

/** KEY=value lines, comments and blank lines skipped, quotes trimmed. */
function parseEnv(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const at = line.indexOf("=");
      return { key: line.slice(0, at).replace(/^export\s+/, "").trim(), value: line.slice(at + 1).trim().replace(/^["']|["']$/g, "") };
    })
    .filter((v) => /^[A-Z_][A-Z0-9_]*$/i.test(v.key));
}

/**
 * Environment variables as a grid of where each one is set. Secrets stay
 * hidden until you press and hold the eye, and hide again as soon as you
 * let go. Paste a whole .env file anywhere and it shows what would be
 * added or changed before it touches anything. A key missing from
 * Production is flagged, since that's where it would hurt.
 */
export function EnvEditor({ defaultValue, onChange, className }: EnvEditorProps) {
  const [vars, setVars] = React.useState(defaultValue);
  const [peek, setPeek] = React.useState<string | null>(null);
  const [incoming, setIncoming] = React.useState<{ key: string; value: string }[] | null>(null);
  const reduce = useReducedMotion();

  const commit = (next: EnvVar[]) => {
    setVars(next);
    onChange?.(next);
  };
  const toggleEnv = (key: string, env: Environment) =>
    commit(vars.map((v) => (v.key === key ? { ...v, in: v.in.includes(env) ? v.in.filter((e) => e !== env) : [...v.in, env] } : v)));

  const onPaste = (event: React.ClipboardEvent) => {
    const parsed = parseEnv(event.clipboardData.getData("text"));
    if (parsed.length < 2) return;
    event.preventDefault();
    setIncoming(parsed);
  };
  const added = incoming?.filter((p) => !vars.some((v) => v.key === p.key)) ?? [];
  const changed = incoming?.filter((p) => vars.some((v) => v.key === p.key && v.value !== p.value)) ?? [];
  const apply = () => {
    if (!incoming) return;
    const next = vars.map((v) => {
      const p = incoming.find((i) => i.key === v.key);
      return p ? { ...v, value: p.value } : v;
    });
    commit([...next, ...added.map((a) => ({ ...a, in: [...ENVIRONMENTS], secret: SECRETISH.test(a.key) }))]);
    setIncoming(null);
  };


  return (
    // The whole editor takes a pasted .env file.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", className)} onPaste={onPaste}>
      <div className="grid grid-cols-[minmax(8rem,1fr)_minmax(8rem,1.2fr)_repeat(3,4.5rem)_2rem] items-center gap-2 border-b px-3 py-2 text-2xs text-muted-foreground">
        <span>Key</span>
        <span>Value</span>
        {ENVIRONMENTS.map((e) => (
          <span className="text-center" key={e}>
            {e === "Development" ? "Dev" : e}
          </span>
        ))}
        <span />
      </div>

      <AnimatePresence initial={false}>
        {incoming && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden border-b bg-chart-1/5"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }}
          >
            <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
              <span className="flex items-center gap-2">
                <ClipboardPasteIcon className="size-4 text-chart-1" />
                <span>
                  Pasted {incoming.length} {incoming.length === 1 ? "variable" : "variables"}: <span className="text-success">{added.length} new</span>,{" "}
                  <span className="text-warning">{changed.length} changed</span>, {incoming.length - added.length - changed.length} the same
                </span>
              </span>
              <span className="flex gap-1.5">
                <Button onClick={() => setIncoming(null)} size="sm" variant="ghost">
                  Discard
                </Button>
                <Button disabled={added.length + changed.length === 0} onClick={apply} size="sm">
                  Apply
                </Button>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ul className="flex flex-col p-1">
        <AnimatePresence initial={false}>
          {vars.map((v) => {
            const missing = !v.in.includes("Production");
            const incomingChange = changed.find((c) => c.key === v.key);
            return (
              <motion.li
                animate={{ opacity: 1 }}
                className={cn(
                  "grid grid-cols-[minmax(8rem,1fr)_minmax(8rem,1.2fr)_repeat(3,4.5rem)_2rem] items-center gap-2 rounded-md px-2 py-1.5",
                  incomingChange && "bg-warning/8",
                )}
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key={v.key}
                layout={!reduce}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs">
                  <span className="truncate">{v.key}</span>
                  {missing && (
                    <span className="shrink-0 text-warning" title="Not set in Production">
                      <TriangleAlertIcon aria-label="Not set in Production" className="size-3.5" />
                    </span>
                  )}
                </span>
                <span className="flex min-w-0 items-center gap-1 font-mono text-xs">
                  <span className={cn("truncate", v.secret && peek !== v.key && "tracking-widest text-muted-foreground")}>
                    {incomingChange ? (
                      <>
                        <span className="text-muted-foreground line-through">{v.secret ? mask(v.value) : v.value}</span>{" "}
                        <span className="text-warning">{v.secret ? mask(incomingChange.value) : incomingChange.value}</span>
                      </>
                    ) : v.secret && peek !== v.key ? (
                      mask(v.value)
                    ) : (
                      v.value
                    )}
                  </span>
                  {v.secret && !incomingChange && (
                    <button
                      aria-label={`Hold to show ${v.key}`}
                      className={cn("focus-ring -m-1 shrink-0 rounded p-1.5 transition-colors", peek === v.key ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                      onBlur={() => setPeek(null)}
                      onKeyDown={(event) => event.key === " " && setPeek(v.key)}
                      onKeyUp={() => setPeek(null)}
                      onPointerCancel={() => setPeek(null)}
                      onPointerDown={() => setPeek(v.key)}
                      onPointerLeave={() => setPeek(null)}
                      onPointerUp={() => setPeek(null)}
                      type="button"
                    >
                      <EyeIcon className="size-3.5" variant="stroke" />
                    </button>
                  )}
                </span>
                {ENVIRONMENTS.map((env) => {
                  const on = v.in.includes(env);
                  return (
                    <button
                      aria-label={`${v.key} in ${env}`}
                      aria-pressed={on}
                      className="flex h-6 items-center justify-center rounded-md transition-colors hover:bg-muted"
                      key={env}
                      onClick={() => toggleEnv(v.key, env)}
                      type="button"
                    >
                      <span
                        className={cn(
                          "size-2.5 rounded-full transition-[background-color,scale] duration-(--duration-fast)",
                          on ? "scale-100 bg-chart-1" : "scale-75 border border-muted-foreground/40",
                          !on && env === "Production" && "border-warning",
                        )}
                      />
                    </button>
                  );
                })}
                <button
                  aria-label={`Remove ${v.key}`}
                  className="focus-ring flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                  onClick={() => commit(vars.filter((x) => x.key !== v.key))}
                  type="button"
                >
                  <Trash2Icon className="size-3.5" variant="stroke" />
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <p className="border-t px-3 py-2 text-2xs text-muted-foreground">Paste a .env file anywhere here to add or update in one go</p>
    </div>
  );
}
