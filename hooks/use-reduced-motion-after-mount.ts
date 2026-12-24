"use client";

import { useReducedMotion } from "motion/react";
import { useMounted } from "@/hooks/use-mounted";

/**
 * Reduced motion, read only after hydration. The server can't know the
 * setting, so it renders with motion and the client switches after mount,
 * without a hydration mismatch.
 */
export function useReducedMotionAfterMount() {
  const prefers = useReducedMotion();
  return useMounted() && Boolean(prefers);
}
