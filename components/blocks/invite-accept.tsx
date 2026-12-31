"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, MapPinIcon } from "@/components/base/icons";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface InviteAcceptProps {
  inviter: string;
  company: string;
  place: string;
  /** What they join as, like "Engineer". */
  jobTitle: string;
  /** People already in, newest first. */
  people: string[];
  you: string;
  /** Days until the invite runs out. */
  expiresIn: number;
  onAccept: () => Promise<void>;
  onDecline?: () => void;
  className?: string;
}

const SHOW = 5;

/**
 * An invite that shows who you'd be joining. Your own avatar waits apart
 * from the group; accept and it slides into the row beside them while
 * the line under it counts you in. Decline stays quiet and one step away.
 */
export function InviteAccept({ inviter, company, place, jobTitle, people, you, expiresIn, onAccept, onDecline, className }: InviteAcceptProps) {
  const [state, setState] = React.useState<"open" | "joining" | "joined" | "declined">("open");
  const reduce = useReducedMotion();
  const joined = state === "joined";
  const row = joined ? [you, ...people] : people;
  const rest = row.length - SHOW;

  const accept = async () => {
    setState("joining");
    await onAccept();
    setState("joined");
  };

  return (
    <div className={cn("flex flex-col items-center gap-5 rounded-2xl border bg-card p-6 text-center shadow-sm", className)}>
      <LayoutGroup>
        <div className="flex items-center gap-4">
          <div className="flex items-center -space-x-2">
            {row.slice(0, SHOW).map((name) => (
              <motion.span key={name} layout={!reduce} layoutId={name} transition={spring.smooth}>
                <GradientAvatar className="ring-2 ring-card" name={name} size="lg" />
              </motion.span>
            ))}
            {rest > 0 && (
              <motion.span
                className="relative flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground text-xs ring-2 ring-card tabular-nums"
                layout={!reduce}
              >
                +{rest}
              </motion.span>
            )}
          </div>
          <AnimatePresence>
            {!joined && state !== "declined" && (
              <motion.span
                className="flex items-center gap-3"
                exit={{ opacity: 0, transition: { duration: duration.fast } }}
                key="you"
              >
                <span aria-hidden className="h-px w-6 border-muted-foreground/40 border-t border-dashed" />
                <motion.span layout={!reduce} layoutId={you} transition={spring.smooth}>
                  <GradientAvatar className="opacity-70 ring-2 ring-card ring-offset-2 ring-offset-card" name={you} size="lg" />
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </LayoutGroup>

      <div className="flex flex-col gap-1.5">
        <h2 className="font-semibold text-lg tracking-tight">
          {joined ? `Welcome to ${company}` : state === "declined" ? "Invite declined" : `Join ${company} at Meridian`}
        </h2>
        <p className="text-muted-foreground text-sm">
          {joined ? (
            <>
              You and {people.length} {people.length === 1 ? "other" : "others"} now share {place}.
            </>
          ) : state === "declined" ? (
            <>We've let {inviter} know. The invite stays open for {expiresIn} {expiresIn === 1 ? "day" : "days"} if you change your mind.</>
          ) : (
            <>
              {inviter} invited you as <span className="text-foreground">{jobTitle}</span>. {people.length} {people.length === 1 ? "person" : "people"} from {company} {people.length === 1 ? "is" : "are"} already here.
            </>
          )}
        </p>
        <p className="flex items-center justify-center gap-1 text-muted-foreground text-xs">
          <MapPinIcon className="size-3.5" />
          {place}
        </p>
      </div>

      {joined ? (
        <motion.p
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1.5 text-sm text-success"
          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
          transition={{ duration: duration.base, ease: ease.out }}
        >
          <CheckIcon className="size-4" variant="stroke" /> Your badge works from tomorrow
        </motion.p>
      ) : state !== "declined" ? (
        <div className="flex w-full flex-col gap-2">
          <Button disabled={state === "joining"} onClick={accept}>
            {state === "joining" ? "Joining…" : `Join as ${you}`}
          </Button>
          <Button
            onClick={() => {
              setState("declined");
              onDecline?.();
            }}
            variant="ghost"
          >
            Decline
          </Button>
          <p className="text-2xs text-muted-foreground">This invite runs out in {expiresIn} {expiresIn === 1 ? "day" : "days"}</p>
        </div>
      ) : null}
    </div>
  );
}
