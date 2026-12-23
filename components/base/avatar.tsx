import {
  AvatarFallback as AvatarFallbackPrimitive,
  AvatarImage as AvatarImagePrimitive,
  Avatar as AvatarPrimitive,
} from "@ui-sdk/react/avatar";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A person's photo with a fallback while it loads or if it fails. Put a
 * GradientAvatar in the fallback so it never shows a gray circle.
 */
export function Avatar({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive>) {
  return (
    <AvatarPrimitive
      className={cn("relative inline-flex size-8 shrink-0 overflow-hidden rounded-full bg-muted", className)}
      {...props}
    />
  );
}

export function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarImagePrimitive>) {
  return <AvatarImagePrimitive className={cn("size-full object-cover", className)} {...props} />;
}

export function AvatarFallback({ className, ...props }: React.ComponentProps<typeof AvatarFallbackPrimitive>) {
  return (
    <AvatarFallbackPrimitive
      className={cn("flex size-full items-center justify-center *:size-full *:rounded-[inherit]", className)}
      {...props}
    />
  );
}
