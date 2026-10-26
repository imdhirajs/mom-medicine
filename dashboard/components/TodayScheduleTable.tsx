"use client";

import { useMemo } from "react";
import type { Slot } from "@/lib/slots";
import { toClock } from "@/lib/slots";
import { MEDICINES } from "@/lib/schedule";
import { CheckIcon, ClockIcon, PillIcon, TimeOfDayIcon } from "@/components/icons";

interface TodayScheduleTableProps {
  slots: Slot[];
  onSelectCall?: (callId: string) => void;
}

const ROUTINE_NAMES: Record<string, string> = {
  "07:00": "Morning (Empty Stomach)",
  "09:00": "Post-Breakfast",
  "14:00": "Afternoon (Post-Lunch)",
  "22:00": "Night (Before Sleep)",
};

const INSTRUCTIONS: Record<string, string> = {
  "07:00": "Take with water on an empty stomach; fasting sugar & BP measurement.",
  "09:00": "Take after breakfast with water.",
  "14:00": "Take after lunch with water.",
  "22:00": "Take before bedtime after dinner.",
};

export function TodayScheduleTable({ slots, onSelectCall }: TodayScheduleTableProps) {
  const scheduleData = useMemo(() => {
    return slots.map((slot) => {
      const slotMeds = MEDICINES.filter((m) => m.time === slot.time);
      return {
        ...slot,
        routineName: ROUTINE_NAMES[slot.time] || slot.label,
        instructions: INSTRUCTIONS[slot.time] || "Take as prescribed.",
        prescribedMeds: slotMeds,
      };
    });
  }, [slots]);

  return (
    <section aria-labelledby="today-schedule-heading" className="w-full">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 id="today-schedule-heading" className="text-2xl font-bold tracking-tight">
            Today&apos;s Medicine Routine
          </h2>
          <p className="text-sm text-fg/60 mt-0.5">
            Prescribed daily medicine slots and today&apos;s real-time confirmation status.
          </p>
        </div>
      </div>

      <div className="glass-strong rounded-3xl overflow-hidden border border-white/10 shadow-xl">
        {/* Desktop / Tablet Table (>= 640px) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-xs uppercase tracking-wider text-fg/60 font-bold">
                <th className="py-3.5 px-4">Time & Routine</th>
                <th className="py-3.5 px-4">Medicines & Doses</th>
                <th className="py-3.5 px-4">Instructions</th>
                <th className="py-3.5 px-4 text-center">Today&apos;s Status</th>
                <th className="py-3.5 px-4 text-right">Call Record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {scheduleData.map((item) => {
                const isTaken = item.state === "taken";
                const isMissed = item.state === "missed" || item.state === "notified";
                const isRetrying = item.state === "retrying";
                const isLive = item.state === "live";

                return (
                  <tr key={item.time} className="hover:bg-white/[0.04] transition-colors">
                    {/* 1. Time & Routine */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span className="h-9 w-9 rounded-2xl glass flex items-center justify-center shrink-0 text-lime">
                          <TimeOfDayIcon hhmm={item.time} size={18} />
                        </span>
                        <div>
                          <div className="font-bold text-base tabular-nums">
                            {toClock(item.time)}
                          </div>
                          <div className="text-xs text-fg/60 font-medium">
                            {item.routineName}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Medicines */}
                    <td className="py-4 px-4 min-w-[220px]">
                      <div className="space-y-1">
                        {item.prescribedMeds.map((m) => (
                          <div key={m.name} className="flex items-baseline gap-1.5 text-xs">
                            <span className="font-semibold text-fg/90">
                              {m.name.split(" (")[0]}
                            </span>
                            <span className="text-fg/50 font-normal">
                              ({m.dosage})
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* 3. Instructions */}
                    <td className="py-4 px-4 text-xs text-fg/65 max-w-xs leading-relaxed">
                      {item.instructions}
                    </td>

                    {/* 4. Status */}
                    <td className="py-4 px-4 text-center whitespace-nowrap">
                      {isTaken ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand text-ink shadow-sm">
                          <CheckIcon size={12} /> Confirmed Taken
                        </span>
                      ) : isRetrying ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber text-ink animate-pulse">
                          Retrying Now
                        </span>
                      ) : isMissed ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-danger text-ink">
                          Missed / Needs Check
                        </span>
                      ) : isLive ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-lime text-ink animate-pulse">
                          Calling Now...
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-fg/60">
                          <ClockIcon size={12} /> Scheduled
                        </span>
                      )}
                    </td>

                    {/* 5. Call Record */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      {item.call ? (
                        <button
                          type="button"
                          onClick={() => onSelectCall && onSelectCall(item.call!.call_id)}
                          className="btn-glass px-3 py-1 text-xs font-semibold hover:bg-white/20 transition-colors"
                        >
                          View Call &rarr;
                        </button>
                      ) : (
                        <span className="text-xs text-fg/40 font-medium">Pending call</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile View (< 640px) */}
        <div className="sm:hidden divide-y divide-white/10">
          {scheduleData.map((item) => {
            const isTaken = item.state === "taken";
            const isMissed = item.state === "missed" || item.state === "notified";
            const isRetrying = item.state === "retrying";

            return (
              <div key={item.time} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-8 w-8 rounded-xl glass flex items-center justify-center text-lime shrink-0">
                      <TimeOfDayIcon hhmm={item.time} size={16} />
                    </span>
                    <div>
                      <div className="font-bold text-base">{toClock(item.time)}</div>
                      <div className="text-xs text-fg/60">{item.routineName}</div>
                    </div>
                  </div>

                  <div>
                    {isTaken ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand text-ink">
                        Taken
                      </span>
                    ) : isRetrying ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber text-ink">
                        Retrying
                      </span>
                    ) : isMissed ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-danger text-ink">
                        Missed
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-fg/60">
                        Scheduled
                      </span>
                    )}
                  </div>
                </div>

                <div className="bg-white/5 rounded-xl p-2.5 text-xs text-fg/80 space-y-1">
                  <p className="font-semibold text-fg/90">Medicines:</p>
                  <p className="text-fg/70">
                    {item.prescribedMeds.map((m) => `${m.name.split(" (")[0]} (${m.dosage})`).join(", ")}
                  </p>
                  <p className="text-[11px] text-fg/50 pt-1 italic">{item.instructions}</p>
                </div>

                {item.call && onSelectCall && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectCall(item.call!.call_id)}
                      className="btn-glass px-3 py-1 text-xs font-semibold"
                    >
                      View Today&apos;s Call &rarr;
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
