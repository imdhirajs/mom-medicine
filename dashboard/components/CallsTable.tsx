"use client";

import { useMemo, useState } from "react";
import type { CallRecord } from "@/lib/store";
import { outcomeOf, type Outcome } from "@/lib/outcome";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  PhoneIcon,
  PillIcon,
  PlayIcon,
  SearchIcon,
} from "@/components/icons";
import { CallDetailModal } from "@/components/CallDetailModal";

interface CallsTableProps {
  calls: CallRecord[];
  initialCount?: number;
  initialCallId?: string;
  title?: string;
  onSelectCall?: (call: CallRecord) => void;
}

type FilterKey = "all" | "today" | "taken" | "not_taken" | "no_answer";

const IST = "Asia/Kolkata";
const when = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: IST, ...opts });

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

function isToday(iso: string): boolean {
  const date = new Date(iso);
  const todayStr = new Date().toLocaleDateString("en-IN", { timeZone: IST });
  const callStr = date.toLocaleDateString("en-IN", { timeZone: IST });
  return todayStr === callStr;
}

function formatCallDate(iso: string) {
  const date = new Date(iso);
  const todayStr = new Date().toLocaleDateString("en-IN", { timeZone: IST });
  const callStr = date.toLocaleDateString("en-IN", { timeZone: IST });

  const timePart = when(iso, { hour: "numeric", minute: "2-digit" });

  if (todayStr === callStr) {
    return { primary: `Today, ${timePart}`, secondary: when(iso, { month: "short", day: "numeric" }) };
  }

  // Check yesterday
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yestStr = yesterday.toLocaleDateString("en-IN", { timeZone: IST });
  if (yestStr === callStr) {
    return { primary: `Yesterday, ${timePart}`, secondary: when(iso, { month: "short", day: "numeric" }) };
  }

  return {
    primary: when(iso, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
    secondary: when(iso, { weekday: "short", year: "numeric" }),
  };
}

export function CallsTable({
  calls,
  initialCount = 10,
  initialCallId,
  title = "Call Log & History",
  onSelectCall,
}: CallsTableProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [count, setCount] = useState(initialCount);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(() => {
    if (initialCallId) {
      return calls.find((c) => c.call_id === initialCallId) || null;
    }
    return null;
  });

  const handleSelect = (call: CallRecord) => {
    if (onSelectCall) {
      onSelectCall(call);
    } else {
      setSelectedCall(call);
    }
  };

  const counts = useMemo(() => {
    let today = 0;
    let taken = 0;
    let not_taken = 0;
    let no_answer = 0;

    for (const c of calls) {
      if (isToday(c.triggered_at)) today++;
      const out = outcomeOf(c);
      if (out === "taken") taken++;
      else if (out === "not_taken") not_taken++;
      else if (out === "no_answer") no_answer++;
    }

    return { all: calls.length, today, taken, not_taken, no_answer };
  }, [calls]);

  const filteredCalls = useMemo(() => {
    return calls.filter((c) => {
      // Filter tab
      if (filter === "today" && !isToday(c.triggered_at)) return false;
      if (filter === "taken" && outcomeOf(c) !== "taken") return false;
      if (filter === "not_taken" && outcomeOf(c) !== "not_taken") return false;
      if (filter === "no_answer" && outcomeOf(c) !== "no_answer") return false;

      // Search term
      if (search.trim()) {
        const q = search.toLowerCase();
        const medMatch = c.medicines.some((m) => m.toLowerCase().includes(q));
        const summaryMatch = c.call_summary?.toLowerCase().includes(q);
        const timeMatch = c.scheduled_time.includes(q);
        const dateMatch = when(c.triggered_at, { month: "short", day: "numeric" }).toLowerCase().includes(q);
        if (!medMatch && !summaryMatch && !timeMatch && !dateMatch) return false;
      }

      return true;
    });
  }, [calls, filter, search]);

  const visibleCalls = filteredCalls.slice(0, count);

  return (
    <section aria-labelledby="calls-table-heading" className="w-full">
      {/* Detail Modal if not externally controlled */}
      {!onSelectCall && (
        <CallDetailModal call={selectedCall} onClose={() => setSelectedCall(null)} />
      )}

      {/* Header with Title and Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <h2 id="calls-table-heading" className="text-2xl font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-fg/60 mt-0.5">
            Click any row to open the complete discussion, play the audio recording, and read the transcript.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search calls or medicines..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-full glass border border-white/10 text-fg placeholder:text-fg/40 focus:outline-none focus:ring-2 focus:ring-[#b7f34a]"
          />
          <SearchIcon size={16} className="absolute left-3 top-2.5 text-fg/40" />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scroll-hide pb-2 mb-4">
        <button
          type="button"
          onClick={() => {
            setFilter("all");
            setCount(initialCount);
          }}
          className={`btn-glass px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
            filter === "all" ? "bg-brand text-ink !shadow-none" : ""
          }`}
        >
          All Calls ({counts.all})
        </button>
        <button
          type="button"
          onClick={() => {
            setFilter("today");
            setCount(initialCount);
          }}
          className={`btn-glass px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
            filter === "today" ? "bg-brand text-ink !shadow-none" : ""
          }`}
        >
          Today ({counts.today})
        </button>
        <button
          type="button"
          onClick={() => {
            setFilter("taken");
            setCount(initialCount);
          }}
          className={`btn-glass px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
            filter === "taken" ? "bg-brand text-ink !shadow-none" : ""
          }`}
        >
          ✅ Confirmed Taken ({counts.taken})
        </button>
        <button
          type="button"
          onClick={() => {
            setFilter("not_taken");
            setCount(initialCount);
          }}
          className={`btn-glass px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
            filter === "not_taken" ? "bg-danger text-ink !shadow-none" : ""
          }`}
        >
          ⚠️ Not Taken ({counts.not_taken})
        </button>
        <button
          type="button"
          onClick={() => {
            setFilter("no_answer");
            setCount(initialCount);
          }}
          className={`btn-glass px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
            filter === "no_answer" ? "bg-warn text-ink !shadow-none" : ""
          }`}
        >
          📵 Missed / No Answer ({counts.no_answer})
        </button>
      </div>

      {/* Main Table Container */}
      <div className="glass-strong rounded-3xl overflow-hidden border border-white/10 shadow-xl">
        {filteredCalls.length === 0 ? (
          <div className="p-10 text-center text-fg/60">
            <PhoneIcon size={32} className="mx-auto text-fg/30 mb-2" />
            <p className="font-semibold text-lg">No calls match your filter</p>
            <p className="text-sm mt-1">Try clearing your search or switching to "All Calls".</p>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table View (>= 640px) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-xs uppercase tracking-wider text-fg/60 font-bold">
                    <th className="py-3.5 px-4">Date & Time (IST)</th>
                    <th className="py-3.5 px-4">Dose & Medicines</th>
                    <th className="py-3.5 px-4 text-center">Call Received?</th>
                    <th className="py-3.5 px-4 text-center">Medicine Status</th>
                    <th className="py-3.5 px-4 text-center">Duration</th>
                    <th className="py-3.5 px-4 text-center">Audio</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visibleCalls.map((call) => {
                    const outcome = outcomeOf(call);
                    const dateFormatted = formatCallDate(call.triggered_at);
                    const wasReceived = outcome === "taken" || outcome === "not_taken" || (call.duration_seconds && call.duration_seconds > 0);

                    return (
                      <tr
                        key={call.call_id}
                        onClick={() => handleSelect(call)}
                        tabIndex={0}
                        role="button"
                        aria-label={`View call for ${dateFormatted.primary}`}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelect(call);
                          }
                        }}
                        className="hover:bg-white/[0.06] focus:bg-white/[0.08] cursor-pointer transition-colors group"
                      >
                        {/* 1. Date & Time */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="font-semibold text-fg/90 flex items-center gap-2">
                            <span>{dateFormatted.primary}</span>
                            {call.attempt > 1 && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber text-ink font-bold">
                                Try {call.attempt}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-fg/50">{dateFormatted.secondary}</div>
                        </td>

                        {/* 2. Dose & Medicines */}
                        <td className="py-4 px-4 min-w-[200px]">
                          <div className="font-semibold text-fg flex items-center gap-1.5">
                            <ClockIcon size={14} className="text-fg/50 shrink-0" />
                            <span>{call.scheduled_time} Slot</span>
                          </div>
                          <div className="text-xs text-fg/65 line-clamp-1 mt-0.5">
                            {call.medicines.length > 0
                              ? call.medicines.map((m) => m.split(" (")[0]).join(", ")
                              : "Medicine reminder"}
                          </div>
                        </td>

                        {/* 3. Call Received? */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          {wasReceived ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <CheckIcon size={12} /> Received
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-coral/20 text-coral border border-coral/30">
                              📵 No Answer
                            </span>
                          )}
                        </td>

                        {/* 4. Medicine Status */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          {outcome === "taken" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-brand text-ink shadow-sm">
                              <CheckIcon size={12} /> Confirmed Taken
                            </span>
                          ) : outcome === "not_taken" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-danger text-ink">
                              <AlertIcon size={12} /> Not Taken
                            </span>
                          ) : outcome === "no_answer" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-white/10 text-fg/60">
                              Unconfirmed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-warn text-ink">
                              Pending
                            </span>
                          )}
                        </td>

                        {/* 5. Duration */}
                        <td className="py-4 px-4 text-center text-xs tabular-nums text-fg/70 whitespace-nowrap">
                          {formatDuration(call.duration_seconds)}
                        </td>

                        {/* 6. Audio status */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          {call.recording_url ? (
                            <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-brand/20 text-lime border border-lime/30 group-hover:scale-110 transition-transform">
                              <PlayIcon size={15} />
                            </span>
                          ) : (
                            <span className="text-fg/30 text-xs">—</span>
                          )}
                        </td>

                        {/* 7. Action Button */}
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            className="btn-glass px-3.5 py-1.5 text-xs font-semibold group-hover:bg-white/20 transition-colors"
                          >
                            Inspect &rarr;
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Adaptive Table View (< 640px) */}
            <div className="sm:hidden divide-y divide-white/10">
              {visibleCalls.map((call) => {
                const outcome = outcomeOf(call);
                const dateFormatted = formatCallDate(call.triggered_at);
                const wasReceived = outcome === "taken" || outcome === "not_taken" || (call.duration_seconds && call.duration_seconds > 0);

                return (
                  <div
                    key={call.call_id}
                    onClick={() => handleSelect(call)}
                    className="p-4 active:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-base flex items-center gap-2">
                          <span>{dateFormatted.primary}</span>
                          {call.attempt > 1 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber text-ink font-bold">
                              Try {call.attempt}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-fg/55 mt-0.5">
                          {call.scheduled_time} Slot •{" "}
                          {call.medicines.map((m) => m.split(" (")[0]).join(", ")}
                        </p>
                      </div>

                      {/* Audio indicator */}
                      {call.recording_url && (
                        <span className="h-8 w-8 rounded-full bg-brand text-ink flex items-center justify-center shrink-0 shadow-sm">
                          <PlayIcon size={14} />
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {wasReceived ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400">
                            <CheckIcon size={10} /> Received
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-coral/20 text-coral">
                            📵 No Answer
                          </span>
                        )}

                        {outcome === "taken" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand text-ink">
                            Taken
                          </span>
                        ) : outcome === "not_taken" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-danger text-ink">
                            Not Taken
                          </span>
                        ) : null}
                      </div>

                      <span className="text-xs text-lime font-semibold flex items-center gap-1">
                        View Details & Audio &rarr;
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Pagination / Expand controls */}
      {filteredCalls.length > visibleCalls.length && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setCount((prev) => prev + 10)}
            className="btn-glass px-6 py-2.5 text-sm font-semibold hover:scale-105 transition-transform"
          >
            Show more calls ({filteredCalls.length - visibleCalls.length} remaining)
          </button>
        </div>
      )}
    </section>
  );
}
