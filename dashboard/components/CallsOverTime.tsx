import type { CallRecord } from "@/lib/store";
import { nowInIST, istDateKey } from "@/lib/schedule";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function CallsOverTime({ calls }: { calls: CallRecord[] }) {
  const days: { day: string; month: string; yes: number; other: number }[] = [];
  const now = nowInIST();

  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = istDateKey(d);
    const dayCalls = calls.filter((c) => {
      const triggeredIST = new Date(new Date(c.triggered_at).getTime() + 5.5 * 60 * 60 * 1000);
      return istDateKey(triggeredIST) === key;
    });
    days.push({
      day: String(d.getUTCDate()),
      month: MONTHS[d.getUTCMonth()],
      yes: dayCalls.filter((c) => c.confirmed === "yes").length,
      other: dayCalls.filter((c) => c.confirmed !== "yes").length,
    });
  }

  const max = Math.max(1, ...days.map((d) => d.yes + d.other));

  return (
    <div className="glass rounded-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl font-semibold">Last 14 days</h2>
          <p className="text-sm text-fg/55">Each bar is one day of calls.</p>
        </div>
        <div className="flex items-center gap-4 text-sm text-fg/65">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-brand !border-0 !shadow-none" /> Confirmed
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-fg/25" /> Not confirmed
          </span>
        </div>
      </div>
      <div className="grid gap-1.5 sm:gap-3 items-end" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
        {days.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-2" title={`${d.day} ${d.month}: ${d.yes} confirmed, ${d.other} not`}>
            <div className="w-full max-w-[28px] h-28 flex flex-col justify-end gap-0.5">
              {d.other > 0 && (
                <div className="w-full rounded-full bg-fg/25" style={{ height: `${(d.other / max) * 100}%`, minHeight: 8 }} />
              )}
              {d.yes > 0 && (
                <div
                  className="w-full rounded-full bg-brand !shadow-none !border-0"
                  style={{ height: `${(d.yes / max) * 100}%`, minHeight: 8 }}
                />
              )}
              {d.yes + d.other === 0 && <div className="w-full h-1 rounded-full bg-fg/15" />}
            </div>
            <span className="text-[11px] text-fg/50 tabular-nums">{i === 0 || d.day === "1" ? `${d.day} ${d.month}` : d.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
