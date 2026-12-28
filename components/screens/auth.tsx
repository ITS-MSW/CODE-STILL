"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { CodeEntry } from "@/components/base/code-entry";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, FingerprintIcon, KeyRoundIcon, LockIcon, MailCheckIcon, MailIcon, ShieldCheckIcon, TriangleAlertIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { PasswordField, scorePassword } from "@/components/base/password-field";
import { Spinner } from "@/components/base/spinner";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AuthProps {
  /** Name shown at the top. */
  product: string;
  /** The account that can sign in, and its password. */
  account: { email: string; name: string; password: string };
  /** An invitation, for creating an account. */
  invite: { email: string; from: string; role: string };
  /** Places to open after signing in. */
  workspaces: { id: string; name: string; members: number }[];
  /** Called when a workspace is picked at the end, to open the app. */
  onEnter?: (workspace: { id: string; name: string }) => void;
  /** Starts with the password filled in, and signing in opens a workspace straight away. For demos. */
  prefill?: boolean;
  /** With `prefill`, the workspace that signing in opens. The first one when left out. */
  workspaceId?: string;
  className?: string;
}

type View = "signin" | "two-step" | "backup" | "signup" | "verify" | "forgot" | "sent" | "reset" | "changed" | "in";
const TRIES = 3;
const LOCK = 30;
const first = (who: string) => who.split(" ")[0];

/**
 * Every way into the app, in one card that changes shape: a password
 * with caps lock and lockout warnings, a passkey, a second step with an
 * authenticator or backup code, remembering the device, joining from an
 * invite with a verified email, and a reset that checks strength and
 * that both passwords match. It ends on picking a workspace.
 */
export function Auth({ product, account, invite, workspaces, onEnter, prefill = false, workspaceId, className }: AuthProps) {
  const reduce = useReducedMotion();
  const [view, setView] = React.useState<View>("signin");
  const [email, setEmail] = React.useState(account.email);
  const [password, setPassword] = React.useState(prefill ? account.password : "");
  const [remember, setRemember] = React.useState(true);
  const [trusted, setTrusted] = React.useState(false);
  const [fails, setFails] = React.useState(0);
  const [lockedFor, setLockedFor] = React.useState(0);
  const [caps, setCaps] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [passkey, setPasskey] = React.useState(false);
  const [name, setName] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [backup, setBackup] = React.useState("");
  const [via, setVia] = React.useState<"password" | "passkey" | "invite">("password");
  const [resend, setResend] = React.useState(0);
  const [height, setHeight] = React.useState<number | "auto">("auto");
  const [inner, setInner] = React.useState<HTMLDivElement | null>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  React.useEffect(() => {
    if (!inner) return;
    const ro = new ResizeObserver(([e]) => setHeight(e.borderBoxSize[0]?.blockSize ?? e.target.getBoundingClientRect().height));
    ro.observe(inner);
    return () => ro.disconnect();
  }, [inner]);

  React.useEffect(() => {
    if (lockedFor <= 0) return;
    const t = setTimeout(() => setLockedFor((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [lockedFor]);
  React.useEffect(() => {
    if (resend <= 0) return;
    const t = setTimeout(() => setResend((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resend]);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, reduce ? 0 : ms));
  const go = (v: View) => {
    setError("");
    setView(v);
  };
  const typed = name || invite.email.split("@")[0]?.split(".").map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" ") || "";

  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockedFor > 0 || busy) return;
    setBusy(true);
    setError("");
    later(700, () => {
      setBusy(false);
      if (email.trim().toLowerCase() !== account.email) {
        setError("No account uses that email.");
        return;
      }
      if (password !== account.password) {
        const n = fails + 1;
        setFails(n);
        setPassword("");
        if (n >= TRIES) {
          setLockedFor(LOCK);
          setFails(0);
          setError("");
        } else setError(`Wrong password. ${TRIES - n} ${TRIES - n === 1 ? "try" : "tries"} left.`);
        return;
      }
      setFails(0);
      setVia("password");
      const straight = prefill ? (workspaces.find((w) => w.id === workspaceId) ?? workspaces[0]) : undefined;
      if (straight && onEnter) {
        // The card stays busy while the app opens behind it.
        setBusy(true);
        onEnter({ id: straight.id, name: straight.name });
        return;
      }
      go(trusted ? "in" : "two-step");
    });
  };

  const usePasskey = () => {
    setPasskey(true);
    later(1700, () => {
      setPasskey(false);
      setVia("passkey");
      go("in");
    });
  };

  const strength = scorePassword(newPassword).score;
  const matches = confirm.length > 0 && confirm === newPassword;

  return (
    <div className={cn("relative grid place-items-center overflow-y-auto bg-background p-6", className)}>
      {/* A quiet field behind the card */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent)]" />
      <div className="relative flex w-full max-w-sm flex-col items-center gap-6">
        <div className="flex items-center gap-2">
          <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-foreground font-semibold text-background text-sm">
            {product[0]}
          </span>
          <span className="font-semibold tracking-tight">{product}</span>
        </div>

        <motion.div
          animate={{ height }}
          className="w-full overflow-hidden rounded-2xl border bg-card shadow-sm"
          initial={false}
          transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
        >
          <div className="p-6" ref={setInner}>
            <ContentSwap className="flex flex-col gap-5" id={view}>
              {view === "signin" && (
                <>
                  <Heading title="Sign in" />
                  <form className="flex flex-col gap-4" onSubmit={signIn}>
                    <Field>
                      <FieldLabel htmlFor="auth-email">Email</FieldLabel>
                      <Input autoComplete="email" id="auth-email" onChange={(e) => setEmail(e.target.value)} type="email" value={email} />
                    </Field>
                    {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions */}
                    <div className="flex flex-col gap-1.5" onKeyDown={(e) => setCaps(e.getModifierState("CapsLock"))} onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}>
                      <div className="flex items-baseline justify-between">
                        <label className="font-medium text-sm" htmlFor="auth-password">
                          Password
                        </label>
                        <button className="focus-ring rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => go("forgot")} type="button">
                          Forgot it?
                        </button>
                      </div>
                      <PasswordField id="auth-password" onValueChange={setPassword} value={password} />
                      <AnimatePresence initial={false}>
                        {caps && (
                          <motion.p animate={{ height: "auto", opacity: 1 }} className="flex items-center gap-1.5 overflow-hidden text-warning-foreground text-xs" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }}>
                            <TriangleAlertIcon className="size-3 text-warning" /> Caps lock is on
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                    {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control */}
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox checked={remember} onCheckedChange={(on) => setRemember(on === true)} />
                      Keep me signed in for 30 days
                    </label>
                    <Alert text={error} />
                    {lockedFor > 0 ? (
                      <div className="flex flex-col gap-2 rounded-lg border border-warning/40 bg-warning/8 p-3 text-sm">
                        <p className="flex items-center gap-2">
                          <LockIcon className="size-3.5 shrink-0 text-warning" />
                          <span>
                            Too many tries. Try again in <span className="font-medium tabular-nums">{lockedFor}s</span>.
                          </span>
                        </p>
                        <Button
                          onClick={() => {
                            setLockedFor(0);
                            setResend(30);
                            go("sent");
                          }}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          <MailIcon className="size-3.5" /> Email me a sign-in link
                        </Button>
                      </div>
                    ) : (
                      <Button disabled={busy || !password} type="submit">
                        {busy ? <Spinner className="size-3.5" /> : null} Sign in
                      </Button>
                    )}
                  </form>
                  <Divider />
                  <Button onClick={usePasskey} type="button" variant="outline">
                    <FingerprintIcon className="size-4" /> Use a passkey
                  </Button>
                </>
              )}

              {view === "two-step" && (
                <>
                  <Back onClick={() => go("signin")} />
                  <Heading icon={ShieldCheckIcon} sub="Enter the 6-digit code from your authenticator app." title="Two-step sign-in" />
                  <div ref={focusFirst}>
                  <CodeEntry
                    aria-label="Authenticator code"
                    onVerify={async (code) => {
                      await new Promise((r) => setTimeout(r, reduce ? 0 : 500));
                      if (code === "000000") return false;
                      later(500, () => {
                        if (remember) setTrusted(true);
                        go("in");
                      });
                      return true;
                    }}
                  />
                  </div>
                  <button className="focus-ring self-start rounded text-muted-foreground text-sm hover:text-foreground" onClick={() => go("backup")} type="button">
                    Use a backup code instead
                  </button>
                </>
              )}

              {view === "backup" && (
                <>
                  <Back onClick={() => go("two-step")} />
                  <Heading icon={KeyRoundIcon} sub="Each backup code works once." title="Backup code" />
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (backup.replace(/\W/g, "").length !== 10) return setError("Backup codes have 10 letters and numbers.");
                      go("in");
                    }}
                  >
                    <Input aria-label="Backup code" autoComplete="one-time-code" className="font-mono uppercase tracking-widest" maxLength={11} onChange={(e) => setBackup(e.target.value)} placeholder="XXXXX-XXXXX" value={backup} />
                    <Alert text={error} />
                    <Button disabled={!backup} type="submit">
                      Continue
                    </Button>
                  </form>
                </>
              )}

              {view === "forgot" && (
                <>
                  <Back onClick={() => go("signin")} />
                  <Heading sub="We'll email you a link to choose a new one." title="Reset your password" />
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setBusy(true);
                      later(600, () => {
                        setBusy(false);
                        setResend(30);
                        go("sent");
                      });
                    }}
                  >
                    <Input aria-label="Email" autoComplete="email" onChange={(e) => setEmail(e.target.value)} type="email" value={email} />
                    <Button disabled={busy || !email.includes("@")} type="submit">
                      {busy && <Spinner className="size-3.5" />} Send link
                    </Button>
                  </form>
                </>
              )}

              {view === "sent" && (
                <>
                  <Heading icon={MailCheckIcon} sub={`It's on its way to ${email}. The link works for 15 minutes.`} title="Check your email" />
                  <div className="flex flex-col gap-2">
                    <Button onClick={() => go("reset")}>
                      Open the link <ArrowRightIcon className="size-3.5" />
                    </Button>
                    <Button disabled={resend > 0} onClick={() => setResend(30)} variant="ghost">
                      {resend > 0 ? `Send again in ${resend}s` : "Send again"}
                    </Button>
                  </div>
                  <button className="focus-ring self-center rounded text-muted-foreground text-sm hover:text-foreground" onClick={() => go("signin")} type="button">
                    Back to sign in
                  </button>
                </>
              )}

              {view === "reset" && (
                <>
                  <Heading sub={email} title="Choose a new password" />
                  <form
                    className="flex flex-col gap-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (newPassword === account.password) return setError("Pick one you haven't used before.");
                      go("changed");
                    }}
                  >
                    <Field>
                      <FieldLabel htmlFor="auth-new">New password</FieldLabel>
                      <PasswordField id="auth-new" meter onValueChange={setNewPassword} value={newPassword} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="auth-confirm">Type it again</FieldLabel>
                      <div className="relative">
                        <Input autoComplete="new-password" className="pr-8" id="auth-confirm" onChange={(e) => setConfirm(e.target.value)} type="password" value={confirm} />
                        <AnimatePresence>
                          {matches && (
                            <motion.span animate={{ opacity: 1, scale: 1 }} className="absolute top-1/2 right-2 -translate-y-1/2 text-success" exit={{ opacity: 0, scale: 0.6 }} initial={reduce ? false : { opacity: 0, scale: 0.6 }}>
                              <CheckIcon className="size-4" variant="stroke" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      {confirm.length > 0 && !matches && confirm.length >= newPassword.length && <p className="text-destructive text-xs">They don't match.</p>}
                    </Field>
                    <Alert text={error} />
                    <Button disabled={strength < 3 || !matches} type="submit">
                      Save password
                    </Button>
                  </form>
                </>
              )}

              {view === "changed" && (
                <>
                  <Heading icon={CheckIcon} sub="Other devices were signed out." title="Password changed" tone="good" />
                  <Button
                    onClick={() => {
                      setPassword("");
                      setNewPassword("");
                      setConfirm("");
                      go("signin");
                    }}
                  >
                    Sign in
                  </Button>
                </>
              )}

              {view === "signup" && (
                <>
                  <div className="flex items-center gap-3 rounded-lg bg-muted/60 p-3 text-sm">
                    <GradientAvatar name={invite.from} size="sm" />
                    <p>
                      <span className="font-medium">{invite.from}</span> invited you to {product}, {invite.role}.
                    </p>
                  </div>
                  <Heading title="Create your account" />
                  <form
                    className="flex flex-col gap-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setResend(30);
                      go("verify");
                    }}
                  >
                    <Field>
                      <FieldLabel htmlFor="auth-name">Your name</FieldLabel>
                      <Input autoComplete="name" id="auth-name" onChange={(e) => setName(e.target.value)} placeholder={typed} value={name} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="auth-invite-email">Email</FieldLabel>
                      <div className="relative">
                        <Input className="pr-16 text-muted-foreground" id="auth-invite-email" readOnly value={invite.email} />
                        <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1 text-muted-foreground text-xs">
                          <LockIcon className="size-3" /> Invite
                        </span>
                      </div>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="auth-signup-password">Password</FieldLabel>
                      <PasswordField id="auth-signup-password" meter onValueChange={setNewPassword} value={newPassword} />
                    </Field>
                    <Button disabled={strength < 3} type="submit">
                      Create account
                    </Button>
                  </form>
                </>
              )}

              {view === "verify" && (
                <>
                  <Back onClick={() => go("signup")} />
                  <Heading icon={MailIcon} sub={`Enter the code we sent to ${invite.email}.`} title="Confirm your email" />
                  <div ref={focusFirst}>
                  <CodeEntry
                    aria-label="Email code"
                    onResend={() => undefined}
                    onVerify={async (code) => {
                      await new Promise((r) => setTimeout(r, reduce ? 0 : 500));
                      if (code === "000000") return false;
                      later(500, () => {
                        setVia("invite");
                        go("in");
                      });
                      return true;
                    }}
                  />
                  </div>
                </>
              )}

              {view === "in" && (
                <>
                  <div className="flex items-center gap-3">
                    <GradientAvatar name={via === "invite" ? typed : account.name} size="lg" />
                    <div>
                      <p className="font-semibold text-lg tracking-tight">{via === "invite" ? `Welcome, ${first(typed)}` : `Welcome back, ${first(account.name)}`}</p>
                      <p className="text-muted-foreground text-sm">
                        {via === "passkey" ? "Signed in with a passkey" : via === "invite" ? "Your account is ready" : remember ? "This device is remembered for 30 days" : "Signed in for this visit"}
                      </p>
                    </div>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {workspaces.map((w, i) => (
                      <motion.li animate={{ opacity: 1, y: 0 }} initial={reduce ? false : { opacity: 0, y: 6 }} key={w.id} transition={{ delay: 0.06 * i, duration: duration.base, ease: ease.out }}>
                        <button className="focus-ring group flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-accent" onClick={() => onEnter?.({ id: w.id, name: w.name })} type="button">
                          <span className="grid size-8 place-items-center rounded-md bg-muted font-medium text-sm">{w.name[0]}</span>
                          <span className="flex-1">
                            <span className="block font-medium text-sm">{w.name}</span>
                            <span className="block text-muted-foreground text-xs">{w.members} members</span>
                          </span>
                          <ArrowRightIcon className="size-3.5 text-muted-foreground transition-transform duration-(--duration-fast) group-hover:translate-x-0.5" />
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                  <button
                    className="focus-ring self-center rounded text-muted-foreground text-sm hover:text-foreground"
                    onClick={() => {
                      setPassword(prefill ? account.password : "");
                      go("signin");
                    }}
                    type="button"
                  >
                    Sign out
                  </button>
                </>
              )}
            </ContentSwap>
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {(view === "signin" || view === "signup") && (
            <motion.p animate={{ opacity: 1 }} className="text-muted-foreground text-sm" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key={view}>
              {view === "signin" ? "Got an invite? " : "Already have an account? "}
              <button className="focus-ring rounded font-medium text-foreground hover:underline" onClick={() => go(view === "signin" ? "signup" : "signin")} type="button">
                {view === "signin" ? "Create your account" : "Sign in"}
              </button>
            </motion.p>
          )}
        </AnimatePresence>
        {view === "signin" && !prefill && <p className="text-muted-foreground/70 text-xs">Demo password: {account.password}</p>}
      </div>

      {/* The system's passkey prompt */}
      <AnimatePresence>
        {passkey && (
          <motion.div animate={{ opacity: 1 }} className="absolute inset-0 z-20 grid place-items-center bg-background/60 backdrop-blur-sm" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} role="dialog" aria-label="Passkey">
            <motion.div animate={{ opacity: 1, scale: 1 }} className="flex w-64 flex-col items-center gap-3 rounded-2xl border bg-popover p-6 text-center shadow-lg" initial={reduce ? false : { opacity: 0, scale: 0.96 }} transition={{ duration: duration.base, ease: ease.out }}>
              <motion.span animate={reduce ? undefined : { opacity: [0.5, 1, 0.5] }} className="text-primary" transition={{ duration: 1.4, repeat: Number.POSITIVE_INFINITY }}>
                <FingerprintIcon className="size-10" />
              </motion.span>
              <p className="font-medium text-sm">Sign in to {product}</p>
              <p className="text-muted-foreground text-xs">{account.email}</p>
              <Button onClick={() => setPasskey(false)} size="sm" variant="ghost">
                Cancel
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Puts the caret in the first field of a step as it opens. */
function focusFirst(el: HTMLDivElement | null) {
  el?.querySelector("input")?.focus({ preventScroll: true });
}

function Heading({ title, sub, icon: Icon, tone }: { title: string; sub?: string; icon?: typeof MailIcon; tone?: "good" }) {
  return (
    <div className="flex flex-col gap-1.5">
      {Icon && (
        <span className={cn("mb-1 grid size-9 place-items-center rounded-full", tone === "good" ? "bg-success/12 text-success" : "bg-muted text-foreground")}>
          <Icon className="size-4" />
        </span>
      )}
      <h2 className="font-semibold text-lg tracking-tight">{title}</h2>
      {sub && <p className="text-muted-foreground text-sm">{sub}</p>}
    </div>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button aria-label="Back" className="focus-ring -mb-2 self-start rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={onClick} type="button">
      <ArrowLeftIcon className="size-4" />
    </button>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-muted-foreground text-xs">
      <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function Alert({ text }: { text: string }) {
  return (
    <AnimatePresence initial={false}>
      {text && (
        <motion.p animate={{ height: "auto", opacity: 1 }} className="overflow-hidden text-destructive text-sm" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} key={text} role="alert">
          {text}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
