import type { SidebarEditorProps } from "@/components/blocks/sidebar-editor";

/** Meridian Works' app areas in their default sidebar, Dec 2026. */
export const sidebarEditor: Pick<SidebarEditorProps, "groups" | "items" | "workspace"> = {
  groups: [
    { id: "company", label: "Company" },
    { id: "sales", label: "Sales" },
    { id: "work", label: "Work" },
    { id: "support", label: "Support" },
    { id: "finance", label: "Finance" },
    { id: "workspace", label: "Workspace" },
  ],
  items: [
    { group: "company", icon: "dashboard", id: "dashboard", label: "Dashboard" },
    { group: "company", icon: "clients", id: "clients", label: "Clients" },
    { group: "company", icon: "members", id: "members", label: "Members" },
    { group: "company", icon: "bookings", id: "bookings", label: "Bookings" },
    { group: "company", icon: "spaces", id: "spaces", label: "Spaces" },
    { group: "sales", icon: "leads", id: "leads", label: "Leads" },
    { group: "sales", icon: "network", id: "network", label: "Network" },
    { group: "sales", icon: "contracts", id: "contracts", label: "Contracts" },
    { group: "work", icon: "work", id: "work", label: "Work" },
    { group: "work", icon: "mail", id: "mail", label: "Mail" },
    { group: "support", icon: "support", id: "support", label: "Support" },
    { group: "support", icon: "automations", id: "automations", label: "Automations" },
    { group: "finance", icon: "finance", id: "finance", label: "Finance" },
    { group: "workspace", icon: "settings", id: "settings", label: "Settings", locked: true },
  ],
  workspace: "Meridian Works",
};
