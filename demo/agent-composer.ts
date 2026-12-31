import type { ModelEffort, ModelOption } from "@/components/base/model-picker";

/** The models Meridian's agents can run on. The names are made up for the demo. */
export const agentModels: ModelOption[] = [
  { hint: "Balanced, for most work", id: "cadence-2", name: "Cadence 2" },
  { hint: "Fast, for quick lookups", id: "cadence-2-swift", name: "Cadence 2 Swift", noEffort: true },
  { badge: "New", disabled: "On the Scale plan", hint: "Best for long work", id: "cadence-2-deep", name: "Cadence 2 Deep" },
  { hint: "Kept for older runs", id: "cadence-1", name: "Cadence 1" },
];

export const agentEfforts: ModelEffort[] = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "max", label: "Max" },
];

/** Long names and a long reason, for the worst-case toggle. */
export const worstAgentModels: ModelOption[] = [
  { badge: "Preview", hint: "Balanced for most back-office work, with long context", id: "w1", name: "Cadence 2.5 Long Context Reasoning Preview" },
  { hint: "Fast", id: "w2", name: "C2", noEffort: true },
  { disabled: "Your workspace admin turned this model off for Riverside and Canal Studio", id: "w3", name: "Cadence Deep Research Experimental" },
];
