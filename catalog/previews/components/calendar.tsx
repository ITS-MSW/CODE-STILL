import { Calendar } from "@/components/base/calendar";

export default function CalendarPreview() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-4">
      <div className="rounded-xl border bg-card shadow-xs">
        <Calendar defaultValue="2026-12-23" today="2026-12-23" unavailable={["2026-12-25", "2026-12-26"]} />
      </div>
      <div className="rounded-xl border bg-card shadow-xs max-md:hidden">
        <Calendar defaultValue={["2027-01-04", "2027-01-08"]} defaultMonth="2027-01" mode="range" today="2026-12-23" />
      </div>
    </div>
  );
}
