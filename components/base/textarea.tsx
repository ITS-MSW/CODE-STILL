import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea";
import type * as React from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = React.ComponentProps<typeof TextareaPrimitive>;

/** Several lines of text. `autoResize` grows it with its content. */
export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <TextareaPrimitive
      className={cn(
        "field-control field-sizing-content min-h-16 w-full min-w-0 resize-none px-2.5 py-1.5 text-foreground text-sm placeholder:text-muted-foreground dark:bg-input/30",
        className,
      )}
      {...props}
    />
  );
}
