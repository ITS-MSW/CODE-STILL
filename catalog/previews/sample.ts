import type { PreviewData } from "../types";

/** Picks the demo or the worst-case value for a preview. */
export function sample<T>(data: PreviewData, demo: T, worst: T): T {
  return data === "worst" ? worst : demo;
}
