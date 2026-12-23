import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { hues, initials } from "@/lib/names";
import { cn } from "@/lib/utils";

export const gradientAvatarVariants = cva(
  "relative inline-flex shrink-0 select-none items-center justify-center font-medium leading-none",
  {
    defaultVariants: { shape: "circle", size: "md", variant: "gradient" },
    variants: {
      shape: { circle: "rounded-full", square: "rounded-[28%]" },
      size: {
        xs: "size-4 text-[0.5rem]",
        sm: "size-5 text-[0.5625rem]",
        md: "size-6 text-[0.625rem]",
        lg: "size-8 text-xs",
        xl: "size-10 text-sm",
        "2xl": "size-14 text-lg",
      },
      variant: {
        gradient: "bg-gradient-avatar shadow-[inset_0_0_0_1px_oklch(1_0_0/0.18)]",
        initials:
          "bg-[oklch(var(--avatar-lightness)_var(--avatar-chroma)_var(--h1)/0.16)] text-[oklch(var(--avatar-lightness)_var(--avatar-chroma)_var(--h1))]",
      },
    },
  },
);

const presenceTone = {
  online: "bg-success",
  away: "bg-warning",
  busy: "bg-destructive",
  offline: "bg-muted-foreground",
} as const;

export interface GradientAvatarProps
  extends Omit<React.ComponentProps<"span">, "children">,
    VariantProps<typeof gradientAvatarVariants> {
  /** Drives the colors and the accessible label. */
  name: string;
  presence?: keyof typeof presenceTone;
}

/**
 * A soft gradient avatar generated from a name: people as circles,
 * companies as rounded squares. Use `variant="initials"` for dense lists.
 */
export function GradientAvatar({
  className,
  name,
  shape,
  size,
  variant,
  presence,
  style,
  ...props
}: GradientAvatarProps) {
  const [h1, h2, h3] = hues(name);
  return (
    <span
      aria-label={name}
      className={cn(gradientAvatarVariants({ shape, size, variant }), className)}
      data-slot="gradient-avatar"
      role="img"
      style={{ "--h1": h1, "--h2": h2, "--h3": h3, ...style } as React.CSSProperties}
      {...props}
    >
      {variant === "initials" && <span aria-hidden>{initials(name)}</span>}
      {presence && (
        <span
          aria-hidden
          className={cn(
            "absolute -right-px -bottom-px size-[30%] min-h-1.5 min-w-1.5 rounded-full ring-2 ring-background",
            presenceTone[presence],
          )}
        />
      )}
    </span>
  );
}

/** Overlapping avatars with a "+N" overflow chip. */
export function AvatarStack({
  className,
  names,
  max = 4,
  size = "md",
  variant,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  names: string[];
  max?: number;
  size?: GradientAvatarProps["size"];
  variant?: GradientAvatarProps["variant"];
}) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className={cn("flex items-center -space-x-1.5", className)} data-slot="avatar-stack" {...props}>
      {shown.map((name, i) => (
        <GradientAvatar
          className="ring-2 ring-background"
          // Two people can share a name, so the position keeps keys unique.
          // oxlint-disable-next-line react/no-array-index-key
          key={`${name}-${i}`}
          name={name}
          size={size}
          variant={variant}
        />
      ))}
      {rest > 0 && (
        <span
          className={cn(
            gradientAvatarVariants({ size }),
            "bg-accent text-subtle-foreground ring-2 ring-background tabular-nums",
          )}
          title={names.slice(max).join(", ")}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}
