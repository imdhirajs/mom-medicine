import Link from "next/link";
import { ArrowUpRight, CalendarIcon, CheckIcon, CrossIcon, TimeOfDayIcon } from "@/components/icons";
import { istMinutesNow, toClock, type Slot, type SlotState } from "@/lib/slots";

// The pill spans 6:00 am to 11:00 pm, which holds all four daily calls.
const START = 6 * 60;
const END = 23 * 60;
const pct = (min: number) => Math.min(100, Math.max(0, ((min - START) / (END - START)) * 100));

const BAD: SlotState[] = ["missed", "notified", "unclear", "late"];

function Marker({ slot, size }: { slot: Slot; size: number }) {
  const bad = BAD.includes(slot.state);
  const tone =
    slot.state === "taken"
      ? "bg-ink text-lime"
      : bad
        ? "bg-danger"
        : slot.state === "retrying" || slot.state === "live"
          ? "bg-warn"
          : "glass-strong text-fg";
  return (
    <span
      className={`flex items-center justify-center rounded-full shrink-0 ${tone}`}
      style={{ width: size, height: size }}
    >
      {slot.state === "taken" ? (
        <CheckIcon />
      ) : bad ? (
        <CrossIcon />
      ) : (
        <TimeOfDayIcon hhmm={slot.time} size={size > 34 ? 18 : 16} />
      )}
    </span>
  );
}

export function ScheduleBar({ slots, dateLabel }: { slots: Slot[]; dateLabel: string }) {
  const nowMin = istMinutesNow();
  const nowPct = pct(nowMin);
  const nowLabel = toClock(
    `${String(Math.floor(nowMin / 60)).padStart(2, "0")}:${String(nowMin % 60).padStart(2, "0")}`
  );

  return (
    <section aria-label="Today's schedule" className="relative">
      <div className="glass-strong flex items-center gap-3 sm:gap-5 rounded-full pl-3 pr-3 py-3 lg:py-3.5">
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-semibold text-base sm:text-lg pl-2 leading-tight">Today&apos;s calls</span>
          <span className="btn-glass hidden sm:flex px-3 py-2 text-sm font-medium">
            <CalendarIcon size={16} />
            {dateLabel}
          </span>
        </div>

        {/* Timeline: wide screens only; narrow screens get the chip row below. */}
        <div className="relative hidden lg:block flex-1 h-14 mx-2">
          <div className="absolute inset-x-0 top-0 h-9 rounded-full bg-fg/10 overflow-hidden">
            <div className="fill-in h-full rounded-full bg-brand !shadow-none !border-0" style={{ width: `${nowPct}%` }} />
          </div>
          <div
            className="absolute -top-3.5 -translate-x-1/2 rounded-full bg-ink text-lime text-[11px] font-semibold px-2 py-0.5 whitespace-nowrap"
            style={{ left: `${nowPct}%` }}
          >
            {nowLabel}
          </div>
          {slots.map((s) => (
            <div
              key={s.time}
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center gap-1"
              style={{ left: `${pct(s.minutes)}%` }}
              title={`${s.label}: ${s.detail}`}
            >
              <Marker slot={s} size={36} />
              <span className="text-[11px] font-semibold text-fg/70 tabular-nums">{s.label}</span>
            </div>
          ))}
        </div>

        <div className="ml-auto lg:ml-0 flex items-center gap-2 shrink-0">
          <span className="hidden min-[400px]:flex h-10 w-10 rounded-full bg-brand items-center justify-center font-semibold">S</span>
          <Link href="/schedule" aria-label="Open full schedule" className="btn-glass h-10 w-10">
            <ArrowUpRight />
          </Link>
        </div>
      </div>

      <ul className="lg:hidden mt-3 flex gap-2 overflow-x-auto scroll-hide -mx-4 px-4 sm:mx-0 sm:px-0">
        {slots.map((s) => (
          <li key={s.time} className="glass flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 shrink-0 text-sm">
            <Marker slot={s} size={32} />
            <span className="font-semibold tabular-nums">{s.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
