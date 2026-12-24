"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BellIcon, BuildingIcon, CheckIcon, LockIcon, RotateCcwIcon, UserIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Spinner } from "@/components/base/spinner";
import { Switch } from "@/components/base/switch";
import { Textarea } from "@/components/base/textarea";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SettingsValues {
  name: string;
  email: string;
  bio: string;
  workspace: string;
  location: string;
  currency: string;
  weekStart: string;
  notifyBookings: boolean;
  notifyPayments: boolean;
  notifyMentions: boolean;
  digest: boolean;
  twoFactor: boolean;
}

export interface SettingsSession {
  id: string;
  device: string;
  place: string;
  seen: string;
  current?: boolean;
}

export interface SettingsProps {
  values: SettingsValues;
  locations: string[];
  sessions: SettingsSession[];
  className?: string;
}

type Section = "profile" | "workspace" | "notifications" | "security";
const SECTIONS: { id: Section; name: string; Icon: typeof UserIcon; keys: (keyof SettingsValues)[] }[] = [
  { Icon: UserIcon, id: "profile", keys: ["name", "email", "bio"], name: "Profile" },
  { Icon: BuildingIcon, id: "workspace", keys: ["workspace", "location", "currency", "weekStart"], name: "Workspace" },
  { Icon: BellIcon, id: "notifications", keys: ["notifyBookings", "notifyPayments", "notifyMentions", "digest"], name: "Notifications" },
  { Icon: LockIcon, id: "security", keys: ["twoFactor"], name: "Security" },
];

/**
 * Account and workspace settings. Every change is held until you save:
 * changed fields get a dot and their own reset, sections with changes are
 * marked, and a bar rises with the count. ⌘S saves, Escape discards.
 */
export function Settings({ values: initial, locations, sessions: initialSessions, className }: SettingsProps) {
  const [saved, setSaved] = React.useState(initial);
  const [values, setValues] = React.useState(initial);
  const [section, setSection] = React.useState<Section>("profile");
  const [saving, setSaving] = React.useState<"idle" | "saving" | "done">("idle");
  const [sessions, setSessions] = React.useState(initialSessions);
  const reduce = useReducedMotion();
  const changed = (Object.keys(values) as (keyof SettingsValues)[]).filter((k) => values[k] !== saved[k]);

  const set = <K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const reset = (key: keyof SettingsValues) => setValues((v) => ({ ...v, [key]: saved[key] }));
  const save = () => {
    if (changed.length === 0) return;
    setSaving("saving");
    setTimeout(() => {
      setSaved(values);
      setSaving("done");
      setTimeout(() => setSaving("idle"), 1400);
    }, 700);
  };

  const field = (key: keyof SettingsValues, label: string, control: React.ReactNode) => (
    <Field className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <FieldLabel className="text-sm">{label}</FieldLabel>
        <AnimatePresence>
          {changed.includes(key) && (
            <motion.span animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1" exit={{ opacity: 0, scale: 0.8 }} initial={reduce ? false : { opacity: 0, scale: 0.8 }}>
              <span className="size-1.5 rounded-full bg-primary" />
              <button aria-label={`Reset ${label}`} className="focus-ring rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={() => reset(key)} type="button">
                <RotateCcwIcon className="size-3" variant="stroke" />
              </button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {control}
    </Field>
  );

  const toggle = (key: keyof SettingsValues, label: string, hint: string) => (
    <div className="flex items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm">
          {label}
          {changed.includes(key) && <span className="size-1.5 rounded-full bg-primary" />}
        </p>
        <p className="text-muted-foreground text-xs">{hint}</p>
      </div>
      <Switch aria-label={label} checked={values[key] as boolean} onCheckedChange={(c) => set(key, c as never)} />
    </div>
  );

  const segmented = (key: "location" | "currency" | "weekStart", options: string[]) => (
    <SegmentedControl aria-label={key} onValueChange={(v) => v && set(key, v as string)} value={values[key]}>
      {options.map((o) => (
        <SegmentedControlItem key={o} value={o}>
          {o}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- ⌘S saves and Escape discards anywhere in the form
    <div
      className={cn("relative grid h-[34rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[12rem_1fr]", className)}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "s") {
          event.preventDefault();
          save();
        } else if (event.key === "Escape" && changed.length) setValues(saved);
      }}
    >
      <nav aria-label="Settings" className="flex flex-col gap-0.5 border-r bg-sunken p-2 max-md:hidden">
        {SECTIONS.map((s) => {
          const dirty = s.keys.some((k) => changed.includes(k));
          return (
            <button
              aria-current={section === s.id ? "page" : undefined}
              className={cn("focus-ring relative flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm", section === s.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              key={s.id}
              onClick={() => setSection(s.id)}
              type="button"
            >
              {section === s.id && <motion.span className="absolute inset-0 rounded-md bg-background shadow-xs" layoutId="settings-section" transition={reduce ? { duration: 0 } : spring.snappy} />}
              <s.Icon className="relative size-4" />
              <span className="relative">{s.name}</span>
              {dirty && <span className="relative ml-auto size-1.5 rounded-full bg-primary" />}
            </button>
          );
        })}
      </nav>

      <div className="min-h-0 overflow-y-auto">
        <AnimatePresence initial={false} mode="wait">
          <motion.div animate={{ opacity: 1, y: 0 }} className="flex max-w-xl flex-col gap-5 p-6 pb-24" exit={{ opacity: 0, y: -4 }} initial={reduce ? false : { opacity: 0, y: 4 }} key={section} transition={{ duration: 0.15 }}>
            <h1 className="font-semibold text-lg tracking-tight">{SECTIONS.find((s) => s.id === section)?.name}</h1>
            {section === "profile" && (
              <>
                <div className="flex items-center gap-3">
                  <GradientAvatar name={values.name || "?"} size="xl" />
                  <p className="text-muted-foreground text-xs">Your avatar follows your name.</p>
                </div>
                {field("name", "Name", <Input onChange={(e) => set("name", e.target.value)} value={values.name} />)}
                {field("email", "Email", <Input onChange={(e) => set("email", e.target.value)} type="email" value={values.email} />)}
                {field("bio", "About", <Textarea onChange={(e) => set("bio", e.target.value)} rows={3} value={values.bio} />)}
              </>
            )}
            {section === "workspace" && (
              <>
                {field("workspace", "Workspace name", <Input onChange={(e) => set("workspace", e.target.value)} value={values.workspace} />)}
                {field("location", "Default location", segmented("location", locations))}
                {field("currency", "Currency", segmented("currency", ["EUR", "GBP", "USD"]))}
                {field("weekStart", "Week starts on", segmented("weekStart", ["Monday", "Sunday"]))}
              </>
            )}
            {section === "notifications" && (
              <div className="flex flex-col divide-y">
                {toggle("notifyBookings", "New bookings", "When a member books a room or desk")}
                {toggle("notifyPayments", "Failed payments", "When a card is declined")}
                {toggle("notifyMentions", "Mentions", "When someone mentions you")}
                {toggle("digest", "Morning digest", "A summary of the day at 8:00")}
              </div>
            )}
            {section === "security" && (
              <>
                <div className="divide-y rounded-xl border px-4">{toggle("twoFactor", "Two-step sign-in", "Ask for a code from your phone at sign-in")}</div>
                <div className="flex flex-col gap-2">
                  <h2 className="font-medium text-sm">Signed in on</h2>
                  <ul className="divide-y rounded-xl border">
                    <AnimatePresence initial={false}>
                      {sessions.map((s) => (
                        <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} key={s.id} transition={spring.snappy}>
                          <div className="flex items-center gap-3 px-4 py-2.5">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm">
                                {s.device}
                                {s.current && <span className="ml-2 text-success text-xs">This device</span>}
                              </p>
                              <p className="text-muted-foreground text-xs">
                                {s.place} · {s.seen}
                              </p>
                            </div>
                            {!s.current && (
                              <Button onClick={() => setSessions((all) => all.filter((x) => x.id !== s.id))} size="sm" variant="ghost">
                                Sign out
                              </Button>
                            )}
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {(changed.length > 0 || saving === "done") && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-xl border bg-popover px-4 py-2.5 shadow-lg md:left-[calc(12rem+1rem)]"
            exit={{ opacity: 0, y: 16 }}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            role="status"
            transition={spring.snappy}
          >
            {saving === "done" ? (
              <span className="flex items-center gap-2 text-sm">
                <CheckIcon className="size-4 text-success" variant="stroke" /> Saved
              </span>
            ) : (
              <>
                <span className="text-sm">
                  {changed.length} unsaved {changed.length === 1 ? "change" : "changes"}
                </span>
                <span className="ml-auto flex items-center gap-2">
                  <Button onClick={() => setValues(saved)} size="sm" variant="ghost">
                    Discard
                  </Button>
                  <Button disabled={saving === "saving"} onClick={save} size="sm">
                    {saving === "saving" ? <Spinner className="size-3.5" /> : null} Save <Kbd className="max-sm:hidden">⌘S</Kbd>
                  </Button>
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
