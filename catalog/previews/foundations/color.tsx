import { TokenValue } from "./token-value";

const groups: { name: string; tokens: { token: string; label: string; ring?: boolean }[] }[] = [
  {
    name: "Brand",
    tokens: [
      { label: "Ink", ring: true, token: "--brand-ink" },
      { label: "Ivory", ring: true, token: "--brand-ivory" },
      { label: "Violet", token: "--brand-violet" },
      { label: "Lavender", token: "--brand-lavender" },
    ],
  },
  {
    name: "Surfaces, back to front",
    tokens: [
      { label: "Stage", ring: true, token: "--stage" },
      { label: "Background", ring: true, token: "--background" },
      { label: "Sunken", ring: true, token: "--sunken" },
      { label: "Card", ring: true, token: "--card" },
      { label: "Popover", ring: true, token: "--popover" },
      { label: "Accent", token: "--accent" },
      { label: "Selected", token: "--selected" },
    ],
  },
  {
    name: "Text",
    tokens: [
      { label: "Foreground", token: "--foreground" },
      { label: "Subtle", token: "--subtle-foreground" },
      { label: "Muted", token: "--muted-foreground" },
      { label: "Primary", token: "--primary" },
      { label: "Highlight", token: "--highlight" },
    ],
  },
  {
    name: "Lines",
    tokens: [
      { label: "Border", token: "--border" },
      { label: "Border strong", token: "--border-strong" },
      { label: "Input", token: "--input" },
      { label: "Ring", token: "--ring" },
    ],
  },
  {
    name: "Feedback",
    tokens: [
      { label: "Info", token: "--info" },
      { label: "Success", token: "--success" },
      { label: "Warning", token: "--warning" },
      { label: "Destructive", token: "--destructive" },
    ],
  },
  {
    name: "Status hues",
    tokens: ["gray", "blue", "green", "amber", "orange", "red", "violet", "pink", "teal"].map((h) => ({
      label: h[0].toUpperCase() + h.slice(1),
      token: `--status-${h}`,
    })),
  },
  {
    name: "Charts",
    tokens: [1, 2, 3, 4, 5].map((n) => ({ label: `Series ${n}`, token: `--chart-${n}` })),
  },
];

export default function ColorsPreview() {
  return (
    <div className="flex w-full max-w-5xl flex-col gap-8">
      {groups.map((g) => (
        <section key={g.name}>
          <h3 className="mb-3 font-mono text-muted-foreground text-xs uppercase tracking-wider">{g.name}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {g.tokens.map((t) => (
              <div className="flex min-w-0 flex-col gap-2" key={t.token}>
                <div
                  className="h-14 rounded-lg shadow-[inset_0_0_0_1px_var(--border)]"
                  style={{ background: `var(${t.token})` }}
                />
                <div className="min-w-0">
                  <div className="truncate font-medium text-xs">{t.label}</div>
                  <div className="truncate font-mono text-2xs text-muted-foreground">{t.token}</div>
                  <TokenValue className="block truncate font-mono text-2xs text-muted-foreground/70" name={t.token} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
