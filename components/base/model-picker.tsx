"use client";

import type * as React from "react";
import { type Aura, auraFor, auraGradient } from "@/components/base/agent-mark";
import { Badge } from "@/components/base/badge";
import { Button } from "@/components/base/button";
import { EffortBars, EffortDial } from "@/components/base/effort-dial";
import { ChevronDownIcon, LockIcon } from "@/components/base/icons";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cn } from "@/lib/utils";

export interface ModelOption {
  id: string;
  name: string;
  /** A few words on what it's for, like "Fast" or "Best for long work". */
  hint?: string;
  /** A short tag after the name, like "New". */
  badge?: string;
  /** It can't be picked. Pass a string to say why: it shows in a tooltip. */
  disabled?: boolean | string;
  /** It takes no effort setting, so the effort dial hides while it's picked. */
  noEffort?: boolean;
  /** The colours of its orb. Falls back to a steady pick from its id. */
  aura?: Aura;
}

export interface ModelEffort {
  id: string;
  label: string;
}

export interface ModelPickerProps {
  models: ModelOption[];
  /** The picked model's id. Leave it out and use `defaultValue` to let the picker keep it. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** How hard the model works, lowest first. Shown as a dial in the same menu and as bars on the trigger. */
  efforts?: ModelEffort[];
  effort?: string;
  defaultEffort?: string;
  onEffortChange?: (id: string) => void;
  /** `sm` for tight toolbars, `md` beside 28px buttons. */
  size?: "sm" | "md";
  /** Something small before the name on the trigger, like the agent's avatar. Without it the model's orb shows. */
  mark?: React.ReactNode;
  /** Opens the menu from anywhere, like "mod+.". */
  shortcut?: string;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom";
  className?: string;
}

const NO_EFFORTS: ModelEffort[] = [];

const reasonOf = (m: ModelOption) => (typeof m.disabled === "string" ? m.disabled : undefined);

function Orb({ model, className }: { model: ModelOption; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-2 shrink-0 rounded-full", model.disabled && "opacity-40 grayscale", className)}
      style={{ background: auraGradient(model.aura ?? auraFor(model.id)) }}
    />
  );
}

/**
 * The model an agent runs on, from a compact trigger that fits a composer's
 * toolbar: the model's orb, its name, effort as rising bars in the effort
 * colours, a chevron. The menu lists the models, each with its orb and a
 * check on the current one; one that can't be picked says why in a
 * tooltip. Effort is an EffortDial on the last row, which keeps the menu
 * open: press or drag the bars, or reach the row and step it with the
 * left and right arrows (Enter steps up and wraps).
 */
export function ModelPicker({
  models,
  value,
  defaultValue,
  onValueChange,
  efforts = NO_EFFORTS,
  effort,
  defaultEffort,
  onEffortChange,
  size = "md",
  mark,
  shortcut,
  disabled,
  align = "start",
  side = "bottom",
  className,
}: ModelPickerProps) {
  const firstOpen = models.find((m) => !m.disabled)?.id ?? models[0]?.id ?? "";
  const [picked, setPicked] = useControllableState({ defaultValue: defaultValue ?? firstOpen, onChange: onValueChange, value });
  const [level, setLevel] = useControllableState({
    defaultValue: defaultEffort ?? efforts[Math.floor((efforts.length - 1) / 2)]?.id ?? "",
    onChange: onEffortChange,
    value: effort,
  });
  const current = models.find((m) => m.id === picked) ?? models.find((m) => m.id === firstOpen);
  if (!current) return null;
  const showEffort = efforts.length > 1 && !current.noEffort;
  const levelAt = efforts.findIndex((e) => e.id === level);
  const levelLabel = efforts[levelAt]?.label;
  return (
    <Menu>
      <MenuTrigger
        aria-label={showEffort && levelLabel ? `Model: ${current.name}, ${levelLabel} effort` : `Model: ${current.name}`}
        disabled={disabled}
        render={<Button className={cn("min-w-0 max-w-56 shrink gap-1 text-muted-foreground data-open:text-foreground", size === "sm" ? "px-1.5" : "px-2", className)} size={size === "sm" ? "xs" : "sm"} variant="ghost" />}
        shortcut={shortcut}
      >
        {mark ? <span className="flex shrink-0 items-center">{mark}</span> : <Orb className="me-0.5" model={current} />}
        <span className="min-w-0 truncate text-foreground">{current.name}</span>
        {showEffort && levelAt >= 0 && <EffortBars bars={efforts.length} level={levelAt + 1} />}
        <ChevronDownIcon className="size-3 shrink-0 opacity-70" variant="stroke" />
      </MenuTrigger>
      <MenuContent align={align} className="w-64" side={side}>
        <MenuGroup>
          <MenuGroupLabel>Model</MenuGroupLabel>
          <MenuRadioGroup onValueChange={(id) => id && setPicked(String(id))} value={current.id}>
            {models.map((m) => {
              const reason = reasonOf(m);
              const row = (
                <>
                  <Orb className={m.hint ? "mt-2.5 self-start" : undefined} model={m} />
                  <span className="flex min-w-0 flex-1 flex-col py-1">
                    <span className="flex min-w-0 items-start gap-1.5">
                      <span className="min-w-0 break-words">{m.name}</span>
                      {m.badge && (
                        <Badge variant="outline">
                          {m.badge}
                        </Badge>
                      )}
                    </span>
                    {m.hint && <span className="line-clamp-2 text-muted-foreground text-xs">{m.hint}</span>}
                  </span>
                  {m.disabled && <LockIcon className="size-3.5" />}
                </>
              );
              if (!reason) {
                return (
                  <MenuRadioItem closeOnSelect disabled={!!m.disabled} key={m.id} label={m.name} value={m.id}>
                    {row}
                  </MenuRadioItem>
                );
              }
              // A disabled row ignores the pointer, so its content takes the
              // hover that opens the tooltip; keyboard focus opens it too.
              return (
                <Tooltip delay={200} key={m.id}>
                  <TooltipTrigger render={<MenuRadioItem disabled label={m.name} value={m.id} />}>
                    <span className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2">{row}</span>
                  </TooltipTrigger>
                  <TooltipContent side="right">{reason}</TooltipContent>
                </Tooltip>
              );
            })}
          </MenuRadioGroup>
        </MenuGroup>
        {showEffort && (
          <>
            <MenuSeparator />
            <MenuItem
              aria-label={`Effort, ${levelLabel ?? ""}`}
              className="justify-between pe-1"
              closeOnSelect={false}
              label="Effort"
              onKeyDown={(event) => {
                // The row holds focus for the dial: left and right step it, Enter steps up and wraps.
                const up = getComputedStyle(event.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
                const to =
                  event.key === up ? Math.min(efforts.length - 1, levelAt + 1)
                  : event.key === "ArrowLeft" || event.key === "ArrowRight" ? Math.max(0, levelAt - 1)
                  : event.key === "Enter" || event.key === " " ? (levelAt + 1) % efforts.length
                  : null;
                if (to === null) return;
                event.preventDefault();
                event.stopPropagation();
                const next = efforts[to];
                if (next) setLevel(next.id);
              }}
            >
              <span className="text-muted-foreground">Effort</span>
              <EffortDial focusable={false} levels={efforts} onValueChange={setLevel} size="lg" value={level} />
              <span aria-live="polite" className="sr-only">
                {levelLabel}
              </span>
            </MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}
