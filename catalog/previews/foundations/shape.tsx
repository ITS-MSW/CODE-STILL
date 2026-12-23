const radii = ["xs", "sm", "md", "lg", "xl", "2xl", "full"];
const shadows = ["xs", "sm", "md", "lg", "xl", "float"];

export default function ShapePreview() {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-10">
      <section>
        <h3 className="mb-4 font-mono text-muted-foreground text-xs uppercase tracking-wider">Radius</h3>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-4">
          {radii.map((r) => (
            <div className="flex flex-col items-center gap-2" key={r}>
              <div className="size-16 border border-border-strong bg-raised" style={{ borderRadius: r === "full" ? "9999px" : `var(--radius-${r})` }} />
              <span className="font-mono text-2xs text-muted-foreground">rounded-{r}</span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-4 font-mono text-muted-foreground text-xs uppercase tracking-wider">Shadow</h3>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-6">
          {shadows.map((s) => (
            <div className="flex flex-col items-center gap-3" key={s}>
              <div className="size-20 rounded-xl bg-card" style={{ boxShadow: `var(--shadow-${s})` }} />
              <span className="font-mono text-2xs text-muted-foreground">shadow-{s}</span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-4 font-mono text-muted-foreground text-xs uppercase tracking-wider">Surface patterns</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex h-28 items-end rounded-xl border bg-dots p-3 font-mono text-2xs text-muted-foreground">bg-dots</div>
          <div className="flex h-28 items-end rounded-xl border bg-aurora p-3 font-mono text-2xs text-muted-foreground">bg-aurora</div>
        </div>
      </section>
    </div>
  );
}
