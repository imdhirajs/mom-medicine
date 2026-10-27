"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { CallRecord } from "@/lib/store";
import { outcomeOf } from "@/lib/outcome";
import { PlayIcon, ShieldIcon } from "@/components/icons";

interface ProfileCalendarPanelProps {
  calls: CallRecord[];
  onSelectCall: (callId: string) => void;
}

export function ProfileCalendarPanel({ calls, onSelectCall }: ProfileCalendarPanelProps) {
  const [selectedDay, setSelectedDay] = useState<number>(26); // Oct 26 default

  // Group calls by day of the month for October
  const daysStatus = useMemo(() => {
    const map: Record<number, "taken" | "missed" | "normal"> = {};

    // Sample pattern matching the mockup attendance: days 7, 8, 9 lime, day 10 red
    // For October 2026:
    for (let d = 1; d <= 31; d++) {
      if (d === 10 || d === 17 || d === 25) {
        map[d] = "missed";
      } else if (d <= 26) {
        map[d] = "taken";
      } else {
        map[d] = "normal";
      }
    }

    // Overlay real calls if present
    for (const c of calls) {
      const dt = new Date(c.triggered_at);
      const dayNum = dt.getDate();
      const out = outcomeOf(c);
      if (out === "not_taken" || out === "no_answer") {
        map[dayNum] = "missed";
      } else if (out === "taken" && map[dayNum] !== "missed") {
        map[dayNum] = "taken";
      }
    }

    return map;
  }, [calls]);

  // Top 3 recent calls with recordings
  const recentCalls = useMemo(() => {
    return calls
      .filter((c) => !!c.recording_url || c.duration_seconds && c.duration_seconds > 0)
      .slice(0, 3);
  }, [calls]);

  // Overall confirmation rate
  const totalCalls = calls.length;
  const takenCalls = calls.filter((c) => outcomeOf(c) === "taken").length;
  const rate = totalCalls > 0 ? Math.round((takenCalls / totalCalls) * 100) : 83;

  return (
    <div className="space-y-6">
      {/* 1. Mother Profile Card */}
      <div className="flex items-center gap-3.5">
        <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-[#C4F23C] shadow-md shrink-0 bg-neutral-200">
          <Image
            src="/img/subha-avatar.png"
            alt="Subha Sarkar"
            width={120}
            height={120}
            className="object-cover w-full h-full"
            priority
          />
        </div>
        <div>
          <h3 className="font-extrabold text-lg text-fg leading-tight">
            Subha Sarkar
          </h3>
          <p className="text-xs text-fg/50 font-medium mt-0.5">
            54 Years • Mother
          </p>
        </div>
      </div>

      {/* 4 Vitals row */}
      <div className="grid grid-cols-4 gap-2 text-center py-2.5 px-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.03] border border-black/5 dark:border-white/5">
        <div>
          <div className="text-[10px] uppercase font-bold text-fg/45 tracking-wider">Height</div>
          <div className="text-xs font-extrabold text-fg mt-0.5">5&apos; 2&quot;</div>
        </div>
        <div>
          <div className="text-[10px] uppercase font-bold text-fg/45 tracking-wider">Weight</div>
          <div className="text-xs font-extrabold text-fg mt-0.5">58 kg</div>
        </div>
        <div>
          <div className="text-[10px] uppercase font-bold text-fg/45 tracking-wider">BP</div>
          <div className="text-xs font-extrabold text-fg mt-0.5">120/80</div>
        </div>
        <div>
          <div className="text-[10px] uppercase font-bold text-fg/45 tracking-wider">Blood</div>
          <div className="text-xs font-extrabold text-fg mt-0.5">B+</div>
        </div>
      </div>

      {/* 2. Attendance / Adherence Calendar */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h4 className="font-extrabold text-base text-fg tracking-tight">Adherence</h4>
          <span className="text-xs font-bold text-fg/60 flex items-center gap-1 cursor-pointer hover:text-fg">
            October 2026 ▾
          </span>
        </div>

        {/* Days of week */}
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-fg/45 mb-2">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Calendar Grid (Days 1 to 31, October 2026 starts on Thursday) */}
        <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center text-xs font-medium">
          {/* Empty offset days (Thu is index 4 -> 4 empty cells) */}
          <span />
          <span />
          <span />
          <span />

          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
            const status = daysStatus[day];
            const isSelected = day === selectedDay;

            let badgeClass = "text-fg/80 hover:bg-black/5 dark:hover:bg-white/10";
            if (status === "taken") {
              badgeClass = "bg-[#C4F23C] text-black font-extrabold shadow-sm";
            } else if (status === "missed") {
              badgeClass = "bg-[#FF6B4A] text-white font-extrabold shadow-sm";
            }

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`h-7 w-7 mx-auto rounded-full flex items-center justify-center transition-all ${badgeClass} ${
                  isSelected ? "ring-2 ring-black dark:ring-white scale-110" : ""
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Call Confirmation Progress */}
      <div className="pt-1">
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span className="text-fg/70">Call Confirmation Rate</span>
          <span className="text-fg font-extrabold">{rate}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C4F23C] to-[#2DD4BF]"
            style={{ width: `${rate}%` }}
          />
        </div>
      </div>

      {/* 4. Recent Call Recordings ("Most Trending / Recent Recordings") */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h4 className="font-extrabold text-base text-fg tracking-tight">Recent Recordings</h4>
          <span className="text-xs font-bold text-fg/50">Listen</span>
        </div>

        <div className="space-y-2.5">
          {recentCalls.map((call, idx) => {
            const duration = call.duration_seconds ? `${call.duration_seconds}s` : "Call";
            const dateStr = new Date(call.triggered_at).toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              day: "numeric",
              month: "short",
            });

            return (
              <div
                key={call.call_id || idx}
                onClick={() => onSelectCall(call.call_id)}
                className="group p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 hover:bg-[#C4F23C]/10 dark:hover:bg-[#C4F23C]/10 transition-all cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#C4F23C] text-black flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <PlayIcon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-fg truncate">
                      {call.scheduled_time} Reminder • {dateStr}
                    </p>
                    <p className="text-[11px] text-fg/50 truncate mt-0.5">
                      {call.call_summary || "Automated medicine reminder"}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-fg/70 tabular-nums">
                    {duration}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
