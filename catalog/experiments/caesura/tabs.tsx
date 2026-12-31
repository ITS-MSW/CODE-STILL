import { CountBadge } from "@/components/base/count-badge";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/base/tabs";

export { Tabs, TabsList, TabsPanel, TabsTab };

const TABS = [
  { count: undefined, label: "Overview" },
  { count: 2, label: "Contracts" },
  { count: 6, label: "Invoices" },
  { count: 14, label: "Emails" },
];

export function TabsTrialDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Tabs defaultValue="Overview">
        <TabsList variant="underline">
          {TABS.map((t) => (
            <TabsTab key={t.label} value={t.label}>
              {t.label}
              {t.count !== undefined && <CountBadge count={t.count} variant="plain" />}
            </TabsTab>
          ))}
        </TabsList>
        {TABS.map((t) => (
          <TabsPanel className="py-4 text-muted-foreground text-sm" key={t.label} value={t.label}>
            {t.label} for Northwind Analytics.
          </TabsPanel>
        ))}
      </Tabs>
      <Tabs defaultValue="open">
        <TabsList variant="pill">
          <TabsTab value="open">Open</TabsTab>
          <TabsTab value="due">Due now</TabsTab>
          <TabsTab value="done">Done</TabsTab>
        </TabsList>
      </Tabs>
    </div>
  );
}
