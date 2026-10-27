"use client";

import { DropIcon, FlameIcon, HeartPulseIcon, PillIcon, ShieldIcon } from "@/components/icons";

interface TopStatCardsProps {
  stats: {
    total: number;
    taken: number;
    missed: number;
    rate: number;
    missedToday: number;
  };
  confirmedTodayCount: number;
  totalTodaySlots: number;
}

export function TopStatCards({
  stats,
  confirmedTodayCount,
  totalTodaySlots,
}: TopStatCardsProps) {
  const cards = [
    {
      value: `${confirmedTodayCount} / ${totalTodaySlots}`,
      label: "Today's Doses",
      sublabel: `${totalTodaySlots > 0 ? Math.round((confirmedTodayCount / totalTodaySlots) * 100) : 0}% confirmed`,
      icon: DropIcon,
      badgeBg: "bg-gradient-to-br from-cyan-400/20 to-teal-500/20 text-cyan-400 border border-cyan-400/30",
    },
    {
      value: `${stats.rate}%`,
      label: "Adherence Rate",
      sublabel: `${stats.taken} of ${stats.total} calls`,
      icon: FlameIcon,
      badgeBg: "bg-gradient-to-br from-amber-400/20 to-orange-500/20 text-orange-400 border border-orange-400/30",
    },
    {
      value: `${stats.total}`,
      label: "Calls Placed",
      sublabel: "Voice AI reminders",
      icon: HeartPulseIcon,
      badgeBg: "bg-gradient-to-br from-rose-400/20 to-red-500/20 text-rose-400 border border-rose-400/30",
    },
    {
      value: `${stats.missedToday}`,
      label: "Needs Follow-up",
      sublabel: stats.missedToday > 0 ? "Check mother now" : "All good today",
      icon: ShieldIcon,
      badgeBg:
        stats.missedToday > 0
          ? "bg-gradient-to-br from-red-500/30 to-rose-600/30 text-rose-400 border border-rose-500/40 animate-pulse"
          : "bg-gradient-to-br from-lime-400/20 to-emerald-500/20 text-lime border border-lime/30",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, i) => (
        <div
          key={i}
          className="bg-white dark:bg-[#161D24] rounded-3xl p-5 shadow-sm border border-black/5 dark:border-white/5 flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5"
        >
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight tabular-nums">
              {c.value}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-fg/75 mt-0.5">
              {c.label}
            </div>
            <div className="text-[11px] text-fg/45 font-medium mt-0.5">
              {c.sublabel}
            </div>
          </div>

          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${c.badgeBg}`}
          >
            <c.icon size={20} />
          </div>
        </div>
      ))}
    </div>
  );
}
