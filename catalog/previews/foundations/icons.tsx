import {
  BellIcon,
  BuildingIcon,
  CalendarIcon,
  ChartColumnIcon,
  CircleCheckIcon,
  FileTextIcon,
  InboxIcon,
  KanbanIcon,
  LayoutDashboardIcon,
  MailIcon,
  MessageSquareIcon,
  ReceiptIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  UsersIcon,
  WorkflowIcon,
  type Icon,
} from "@/components/base/icons";

const icons: [string, Icon][] = [
  ["Dashboard", LayoutDashboardIcon],
  ["Inbox", InboxIcon],
  ["Messages", MessageSquareIcon],
  ["Emails", MailIcon],
  ["Meetings", CalendarIcon],
  ["Tasks", CircleCheckIcon],
  ["Notes", FileTextIcon],
  ["Customers", UsersIcon],
  ["Locations", BuildingIcon],
  ["Invoices", ReceiptIcon],
  ["Pipeline", KanbanIcon],
  ["Reports", ChartColumnIcon],
  ["Workflows", WorkflowIcon],
  ["Agents", SparklesIcon],
  ["Notifications", BellIcon],
  ["Search", SearchIcon],
  ["Settings", SettingsIcon],
];

export default function IconsPreview() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <p className="text-muted-foreground text-sm">
        Keyline Icons on a 24px grid. Duotone by default, fill for active states, stroke for dense UI. 16px in buttons, 14px in rows, 12px in pills.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
        {icons.map(([label, Icon]) => (
          <div className="flex flex-col items-center gap-2 rounded-lg border bg-card p-3 text-muted-foreground" key={label}>
            <Icon className="size-4 text-foreground" />
            <span className="truncate text-2xs">{label}</span>
          </div>
        ))}
      </div>
      <div className="flex items-end gap-6 text-foreground">
        {[12, 14, 16, 20].map((size) => (
          <div className="flex flex-col items-center gap-2" key={size}>
            <SparklesIcon style={{ height: size, width: size }} />
            <span className="font-mono text-2xs text-muted-foreground">{size}px</span>
          </div>
        ))}
      </div>
    </div>
  );
}
