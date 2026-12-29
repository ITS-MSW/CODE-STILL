import type { WorkflowWizardProps } from "@/components/blocks/workflow-wizard";

/** Meridian Works' locations and the staff who own workflows, Dec 2026. */
export const workflowWizard: Omit<WorkflowWizardProps, "open" | "onOpenChange" | "onCreate" | "className"> = {
  locations: ["Atlas House", "Riverside", "Canal Studio"],
  me: "Karim Haddad",
  owners: ["Karim Haddad", "Salma Idrissi", "Noah Berger", "Inès Laurent", "Lena Fischer", "Yuki Tanaka"],
};
