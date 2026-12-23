"use client";

import {
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  Pagination as PaginationPrimitive,
} from "@ui-sdk/react/pagination";
import type * as React from "react";
import { buttonVariants } from "@/components/base/button";
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

const pageClass = cn(
  buttonVariants({ size: "icon", variant: "ghost" }),
  "min-w-7 w-auto px-1.5 tabular-nums text-muted-foreground data-current:border-input data-current:bg-background data-current:text-foreground data-current:shadow-xs",
);

/** Pages through a long list. Give it `pageCount`; it works out the ellipses. */
export function Pagination({ className, ...props }: Omit<React.ComponentProps<typeof PaginationPrimitive>, "children">) {
  return (
    <PaginationPrimitive aria-label="Pagination" className={cn("flex", className)} {...props}>
      <PaginationList className="flex items-center gap-0.5">
        {({ items }) => (
          <>
            <PaginationItem>
              <PaginationPrevious aria-label="Previous page" className={pageClass}>
                <ChevronLeftIcon variant="stroke" />
              </PaginationPrevious>
            </PaginationItem>
            {items.map((item) => (
              <PaginationItem key={item}>
                {typeof item === "number" ? (
                  <PaginationLink className={pageClass} page={item} />
                ) : (
                  <PaginationEllipsis className="flex size-7 items-center justify-center text-muted-foreground">
                    <MoreHorizontalIcon className="size-4" />
                  </PaginationEllipsis>
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext aria-label="Next page" className={pageClass}>
                <ChevronRightIcon variant="stroke" />
              </PaginationNext>
            </PaginationItem>
          </>
        )}
      </PaginationList>
    </PaginationPrimitive>
  );
}
