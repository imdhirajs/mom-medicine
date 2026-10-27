"use client";

import { useState } from "react";
import type { Slot } from "@/lib/slots";
import type { CallRecord } from "@/lib/store";
import { TopStatCards } from "@/components/TopStatCards";
import { ActivityWaveChart } from "@/components/ActivityWaveChart";
import { NextDoseProgressCard } from "@/components/NextDoseProgressCard";
import { DashboardBottomCards } from "@/components/DashboardBottomCards";
import { ProfileCalendarPanel } from "@/components/ProfileCalendarPanel";
import { CallsTable } from "@/components/CallsTable";
import { CallDetailModal } from "@/components/CallDetailModal";
import { BellIcon, SearchIcon, VideoIcon } from "@/components/icons";

interface MockupDashboardProps {
  slots: Slot[];
  calls: CallRecord[];
  stats: {
    total: number;
    taken: number;
    missed: number;
    rate: number;
    missedToday: number;
  };
  initialCallId?: string;
}

export function MockupDashboard({
  slots,
  calls,
  stats,
  initialCallId,
}: MockupDashboardProps) {
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(() => {
    if (initialCallId) {
      return calls.find((c) => c.call_id === initialCallId) || null;
    }
    return null;
  });
  const [timeFilter, setTimeFilter] = useState<"Weekly" | "Monthly" | "Today">("Weekly");
  const [showFullLogs, setShowFullLogs] = useState<boolean>(false);

  const handleSelectCallById = (callId: string) => {
    const found = calls.find((c) => c.call_id === callId);
    if (found) {
      setSelectedCall(found);
    }
  };

  const confirmedTodayCount = slots.filter((s) => s.state === "taken").length;

  return (
    <>
      {/* Audio & Discussion Modal */}
      <CallDetailModal
        call={selectedCall}
        onClose={() => setSelectedCall(null)}
      />

      {/* Main Grid: 2 Columns (Center Main Panel + Right Profile/Calendar Panel) */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        
        {/* CENTER / MAIN DASHBOARD AREA */}
        <div className="space-y-6 min-w-0">
          
          {/* Top Greeting Header (Exact mockup style) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                Good Morning, Dhiraj
              </h1>
              <p className="text-xs sm:text-sm text-fg/55 font-medium mt-0.5">
                Monitoring mother&apos;s daily medicine routine & voice reminders...
              </p>
            </div>

            {/* Quick Actions (Weekly Pill, Search, Bell) */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              {/* Dropdown Pill */}
              <div className="relative">
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as any)}
                  className="appearance-none bg-[#0E1317] text-white font-bold text-xs py-2 pl-3.5 pr-8 rounded-full border border-white/10 shadow-sm cursor-pointer hover:bg-black/90 focus:outline-none"
                >
                  <option value="Today">Today ▾</option>
                  <option value="Weekly">Weekly ▾</option>
                  <option value="Monthly">Monthly ▾</option>
                </select>
              </div>

              {/* Search button */}
              <button
                type="button"
                aria-label="Search records"
                className="w-9 h-9 rounded-full bg-white dark:bg-[#161D24] border border-black/5 dark:border-white/10 flex items-center justify-center text-fg/70 hover:text-fg shadow-sm transition-transform hover:scale-105"
              >
                <SearchIcon size={16} />
              </button>

              {/* Notification bell */}
              <button
                type="button"
                aria-label="Alerts"
                className="w-9 h-9 rounded-full bg-white dark:bg-[#161D24] border border-black/5 dark:border-white/10 flex items-center justify-center text-fg/70 hover:text-fg shadow-sm relative transition-transform hover:scale-105"
              >
                <BellIcon size={16} />
                {stats.missedToday > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                )}
              </button>
            </div>
          </div>

          {/* 1. Top 4 Metric Cards */}
          <TopStatCards
            stats={stats}
            confirmedTodayCount={confirmedTodayCount}
            totalTodaySlots={slots.length}
          />

          {/* 2. Middle Row: Wave Chart (60%) + Next Dose Progress (40%) */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-4">
            <ActivityWaveChart calls={calls} />
            <NextDoseProgressCard slots={slots} adherenceRate={stats.rate} />
          </div>

          {/* 3. Bottom Row: 3 Feature Cards (Prescription, AI Caller, Routine Slots) */}
          <DashboardBottomCards
            slots={slots}
            onSelectCall={handleSelectCallById}
          />

          {/* 4. Expandable Complete Systematic Call Logs Table */}
          <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <VideoIcon size={18} className="text-[#C4F23C]" />
                <h3 className="font-bold text-base sm:text-lg text-fg tracking-tight">
                  Detailed Call Activity & Audio History
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFullLogs(!showFullLogs)}
                className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 text-fg hover:bg-[#C4F23C] hover:text-black transition-all"
              >
                {showFullLogs ? "Show Less" : "View All Rows"}
              </button>
            </div>

            <CallsTable
              calls={calls}
              initialCount={showFullLogs ? 50 : 5}
              onSelectCall={setSelectedCall}
              title=""
            />
          </div>

        </div>

        {/* RIGHT SIDEBAR PANEL: Mother Profile, Calendar & Audio Playback Cards */}
        <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5 h-fit sticky top-6">
          <ProfileCalendarPanel
            calls={calls}
            onSelectCall={handleSelectCallById}
          />
        </div>

      </div>
    </>
  );
}
