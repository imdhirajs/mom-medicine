import { Orb } from "@/components/Orb";
import { CheckIcon, CrossIcon } from "@/components/icons";
import type { Slot, SlotState } from "@/lib/slots";

const ACTIVE: SlotState[] = ["live", "retrying", "upcoming", "late"];
const BAD: SlotState[] = ["missed", "notified", "unclear", "late"];

function calledAt(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function DoseCards({ slots }: { slots: Slot[] }) {
  if (slots.length === 0) {
    return <p className="text-fg/60">No medicines are scheduled for today.</p>;
  }
  const nextTime = slots.find((s) => ACTIVE.includes(s.state))?.time;

  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {slots.map((s) => {
        const hot = s.time === nextTime;
        const bad = BAD.includes(s.state);
        const rest = s.medicines.slice(0, 3);
        const extra = s.medicines.length - rest.length;
        return (
          <li
            key={s.time}
            className={`relative overflow-hidden rounded-card p-5 flex flex-col min-h-[224px] ${hot ? "bg-brand" : "glass"}`}
          >
            <Orb hhmm={s.time} size={80} className="absolute top-3 right-3 w-20 h-20 drop-shadow-xl" />

            <div className="flex items-center gap-2 h-9">
              {s.state === "taken" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand !shadow-none px-3 py-1.5 text-xs font-semibold">
                  <CheckIcon size={12} /> Taken
                </span>
              )}
              {bad && s.state !== "late" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-danger px-3 py-1.5 text-xs font-semibold">
                  <CrossIcon size={12} /> Needs a look
                </span>
              )}
              {hot && <span className="rounded-full bg-ink/85 text-lime px-3 py-1.5 text-xs font-semibold">Next</span>}
            </div>

            <p className="mt-5 text-3xl font-semibold tabular-nums tracking-tight">{s.label}</p>
            <p className={`mt-1 text-sm leading-snug ${hot ? "text-ink/70" : "text-fg/60"}`}>
              {rest.join(", ")}
              {extra > 0 && ` +${extra} more`}
            </p>

            <div className="mt-auto pt-4">
              <p
                className={`text-sm font-semibold ${
                  hot ? "" : bad ? "text-[color:var(--danger-text)]" : s.state === "taken" ? "text-[color:var(--success-text)]" : "text-fg/80"
                }`}
              >
                {s.detail}
              </p>
              {s.call && (
                <p className={`text-xs mt-0.5 ${hot ? "text-ink/60" : "text-fg/50"}`}>
                  Called at {calledAt(s.call.triggered_at)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
