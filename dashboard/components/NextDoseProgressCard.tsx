"use client";

import Image from "next/image";
import type { Slot } from "@/lib/slots";
import { toClock } from "@/lib/slots";
import { ClockIcon, PillIcon } from "@/components/icons";

interface NextDoseProgressCardProps {
  slots: Slot[];
  adherenceRate: number;
}

export function NextDoseProgressCard({ slots, adherenceRate }: NextDoseProgressCardProps) {
  const confirmedCount = slots.filter((s) => s.state === "taken").length;
  const todayProgress = slots.length > 0 ? Math.round((confirmedCount / slots.length) * 100) : 0;

  const nextSlot = slots.find((s) =>
    ["upcoming", "live", "retrying", "late"].includes(s.state)
  );

  return (
    <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5 flex flex-col justify-between relative overflow-hidden">
      {/* Title */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-bold text-lg text-fg tracking-tight">Today&apos;s Routine</h3>
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#C4F23C] text-black">
          Active Plan
        </span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_120px] sm:grid-cols-[minmax(0,1fr)_140px] items-center gap-3">
        {/* Left Side: Stats & Progress Bars */}
        <div className="space-y-4">
          {/* Next Dose Highlight */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-fg/60">
              <ClockIcon size={14} className="text-lime" />
              <span>Next Call</span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
              {nextSlot ? toClock(nextSlot.time) : "All Done"}
            </div>
            <p className="text-xs text-fg/65 line-clamp-1 mt-0.5 font-medium">
              {nextSlot
                ? `${nextSlot.label} • ${nextSlot.medicines.map((m) => m.split(" (")[0]).slice(0, 2).join(", ")}`
                : "All today's reminders placed"}
            </p>
          </div>

          {/* Progress Bar 1: Today's confirmation */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-fg/60">Today&apos;s Doses</span>
              <span className="text-fg font-bold">{confirmedCount} of {slots.length} ({todayProgress}%)</span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C4F23C] to-[#2DD4BF] transition-all duration-500"
                style={{ width: `${Math.max(5, todayProgress)}%` }}
              />
            </div>
          </div>

          {/* Progress Bar 2: Overall Weekly Adherence */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-fg/60">Weekly Adherence</span>
              <span className="text-fg font-bold">{adherenceRate}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#818CF8] transition-all duration-500"
                style={{ width: `${Math.max(5, adherenceRate)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right Side: Circular Lime Halo with 3D Pill Artwork */}
        <div className="flex items-center justify-center relative">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#C4F23C] flex items-center justify-center shadow-lg relative overflow-hidden group">
            <Image
              src="/img/hero-pills.png"
              alt="3D Medicine Pills"
              width={160}
              height={160}
              priority
              className="object-contain w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_12px_20px_rgba(0,0,0,0.25)] group-hover:scale-110 transition-transform duration-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
