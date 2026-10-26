"use client";

import type { Slot } from "@/lib/slots";
import { toClock } from "@/lib/slots";
import { CheckIcon, ClockIcon, PhoneIcon, PillIcon } from "@/components/icons";

interface DashboardSummaryProps {
  slots: Slot[];
  sample: boolean;
  stats: {
    total: number;
    taken: number;
    missed: number;
    rate: number;
    missedToday: number;
  };
}

const IST = "Asia/Kolkata";

export function DashboardSummary({ slots, sample, stats }: DashboardSummaryProps) {
  const dateLong = new Date().toLocaleDateString("en-IN", {
    timeZone: IST,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const confirmedToday = slots.filter((s) => s.state === "taken").length;
  const nextSlot = slots.find((s) =>
    ["upcoming", "live", "retrying", "late"].includes(s.state)
  );

  return (
    <div className="glass-strong rounded-3xl p-6 sm:p-8 mb-8 border border-white/10 shadow-xl">
      {/* Title & Date */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Subha&apos;s Medicine Care
            </h1>
            {sample && (
              <span className="bg-warn text-ink text-xs font-bold px-2.5 py-0.5 rounded-full">
                Sample Data
              </span>
            )}
          </div>
          <p className="text-sm sm:text-base text-fg/65 mt-1 font-medium">
            {dateLong} • Indian Standard Time (IST)
          </p>
        </div>

        {/* Next Call Quick Pill */}
        {nextSlot ? (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl glass border border-lime/30 text-sm font-semibold">
            <ClockIcon size={16} className="text-lime" />
            <span>
              Next Call:{" "}
              <strong className="text-lime font-bold">
                {toClock(nextSlot.time)}
              </strong>{" "}
              ({nextSlot.label})
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl glass border border-emerald-500/30 text-sm font-semibold text-emerald-400">
            <CheckIcon size={16} />
            <span>All scheduled calls completed for today</span>
          </div>
        )}
      </div>

      {/* 4 Systematic Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Metric 1: Today's Doses */}
        <div className="glass rounded-2xl p-4 border border-white/5">
          <div className="flex items-center justify-between text-fg/60 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Today&apos;s Doses</span>
            <PillIcon size={16} className="text-lime" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-bold tabular-nums">
              {confirmedToday} / {slots.length}
            </span>
            <span className="text-xs font-bold text-lime">
              {slots.length > 0
                ? `${Math.round((confirmedToday / slots.length) * 100)}%`
                : "0%"}
            </span>
          </div>
          <p className="text-xs text-fg/50 mt-1">Confirmed taken today</p>
        </div>

        {/* Metric 2: Adherence Rate */}
        <div className="glass rounded-2xl p-4 border border-white/5">
          <div className="flex items-center justify-between text-fg/60 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Overall Adherence</span>
            <CheckIcon size={16} className="text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-bold tabular-nums">
              {stats.rate}%
            </span>
            <span className="text-xs font-semibold text-fg/60">
              ({stats.taken} of {stats.total})
            </span>
          </div>
          <p className="text-xs text-fg/50 mt-1">Total confirmed calls</p>
        </div>

        {/* Metric 3: Total Calls */}
        <div className="glass rounded-2xl p-4 border border-white/5">
          <div className="flex items-center justify-between text-fg/60 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Calls Placed</span>
            <PhoneIcon size={16} className="text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-bold tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs font-medium text-fg/60">calls</span>
          </div>
          <p className="text-xs text-fg/50 mt-1">Automatic reminders</p>
        </div>

        {/* Metric 4: Follow-up needed */}
        <div className="glass rounded-2xl p-4 border border-white/5">
          <div className="flex items-center justify-between text-fg/60 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Needs Follow-up</span>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                stats.missedToday > 0 ? "bg-coral animate-ping" : "bg-emerald-500"
              }`}
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-3xl sm:text-4xl font-bold tabular-nums ${
                stats.missedToday > 0 ? "text-coral" : ""
              }`}
            >
              {stats.missedToday}
            </span>
            <span className="text-xs font-medium text-fg/60">today</span>
          </div>
          <p className="text-xs text-fg/50 mt-1">
            {stats.missedToday > 0
              ? "Check on mother now"
              : "No missed calls today"}
          </p>
        </div>
      </div>
    </div>
  );
}
