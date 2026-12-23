"use client";

import * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { RelativeTime } from "@/components/base/relative-time";
import { Tag } from "@/components/base/tag";
import { cn } from "@/lib/utils";

export interface Conversation {
  id: string;
  from: string;
  subject: string;
  preview: string;
  at: Date;
  unread?: boolean;
  label?: string;
}

/**
 * A list of conversations with unread dots. Arrow keys move the selection,
 * like a mail client; opening one marks it read.
 */
export function InboxList({ items }: { items: Conversation[] }) {
  const [list, setList] = React.useState(items);
  const [active, setActive] = React.useState(items[0]?.id);
  const refs = React.useRef(new Map<string, HTMLButtonElement>());

  const open = (id: string) => {
    setActive(id);
    setList((current) => current.map((c) => (c.id === id ? { ...c, unread: false } : c)));
  };

  const onKey = (event: React.KeyboardEvent, index: number) => {
    const next = event.key === "ArrowDown" ? index + 1 : event.key === "ArrowUp" ? index - 1 : null;
    if (next === null || !list[next]) return;
    event.preventDefault();
    open(list[next].id);
    refs.current.get(list[next].id)?.focus();
  };

  const unread = list.filter((c) => c.unread).length;

  return (
    <div className="w-full overflow-hidden rounded-xl border bg-card">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="font-medium text-sm">Inbox</h3>
        <span className="text-muted-foreground text-xs tabular-nums">{unread} unread</span>
      </header>
      <ul className="divide-y">
        {list.map((item, index) => (
          <li key={item.id}>
            <button
              aria-current={active === item.id ? "true" : undefined}
              className={cn(
                "focus-ring relative grid w-full cursor-pointer grid-cols-[auto_1fr_auto] gap-x-3 gap-y-0.5 px-4 py-3 text-left transition-colors duration-(--duration-fast) hover:bg-muted/60",
                active === item.id && "bg-selected hover:bg-selected",
              )}
              onClick={() => open(item.id)}
              onKeyDown={(event) => onKey(event, index)}
              ref={(element) => {
                if (element) refs.current.set(item.id, element);
                else refs.current.delete(item.id);
              }}
              tabIndex={active === item.id ? 0 : -1}
              type="button"
            >
              <span className="row-span-2 pt-0.5">
                <GradientAvatar name={item.from} size="sm" />
              </span>
              <span className={cn("truncate text-sm", item.unread ? "font-semibold" : "font-medium")}>{item.from}</span>
              <span className="flex items-center gap-2 text-muted-foreground text-xs">
                {item.unread && <span aria-label="Unread" className="size-1.5 rounded-full bg-primary" />}
                <RelativeTime date={item.at} />
              </span>
              <span className="col-span-2 flex min-w-0 items-center gap-2">
                <span className={cn("truncate text-sm", item.unread ? "text-foreground" : "text-muted-foreground")}>
                  <span className="font-medium">{item.subject}</span> · {item.preview}
                </span>
                {item.label && <Tag className="ms-auto shrink-0">{item.label}</Tag>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
