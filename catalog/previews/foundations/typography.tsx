const scale = [
  { className: "text-4xl font-semibold tracking-tighter", label: "Display", token: "text-4xl · semibold · -0.02em" },
  { className: "text-2xl font-semibold tracking-tighter", label: "Page title", token: "text-2xl · semibold" },
  { className: "text-[1.375rem] font-medium tracking-tighter tabular-nums", label: "Metric", token: "22px · medium · tabular" },
  { className: "text-lg font-medium", label: "Section", token: "text-lg · 16px" },
  { className: "text-base", label: "Reading", token: "text-base · 14px" },
  { className: "text-sm", label: "UI (default)", token: "text-sm · 13px" },
  { className: "text-xs text-muted-foreground", label: "Meta", token: "text-xs · 12px" },
  { className: "text-2xs text-muted-foreground uppercase tracking-wider font-mono", label: "Overline", token: "text-2xs · 11px · mono" },
];

export default function TypographyPreview() {
  return (
    <div className="flex w-full max-w-3xl flex-col divide-y">
      {scale.map((s) => (
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr] sm:items-baseline" key={s.label}>
          <div>
            <div className="font-medium text-xs">{s.label}</div>
            <div className="font-mono text-2xs text-muted-foreground">{s.token}</div>
          </div>
          <div className={`truncate ${s.className}`}>Renewing in 60 days · $427,920</div>
        </div>
      ))}
      <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]">
        <div>
          <div className="font-medium text-xs">Families</div>
          <div className="font-mono text-2xs text-muted-foreground">--font-sans · --font-mono</div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-lg">Inter — the quick brown fox</span>
          <span className="font-mono text-base">Geist Mono — INV-00148 · 0123456789</span>
        </div>
      </div>
    </div>
  );
}
