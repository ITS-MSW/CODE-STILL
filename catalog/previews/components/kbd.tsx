import { Kbd, KbdGroup } from "@/components/base/kbd";

const shortcuts = [
  { keys: ["⌘", "K"], label: "Search anything" },
  { keys: ["⌘", "Y"], label: "Ask an agent" },
  { keys: ["⌘", "↵"], label: "Send comment" },
  { keys: ["Esc"], label: "Close panel" },
];

export default function KbdPreview() {
  return (
    <div className="flex w-64 flex-col gap-2">
      {shortcuts.map((s) => (
        <div className="flex items-center justify-between text-sm" key={s.label}>
          <span className="text-muted-foreground">{s.label}</span>
          <KbdGroup>
            {s.keys.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </KbdGroup>
        </div>
      ))}
    </div>
  );
}
