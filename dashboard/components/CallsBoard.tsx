"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  AlertIcon,
  ArrowUpRight,
  ChatIcon,
  CheckIcon,
  ClockIcon,
  PhoneIcon,
  PillIcon,
  PlayIcon,
  ShieldIcon,
} from "@/components/icons";
import { Orb } from "@/components/Orb";
import type { CallRecord } from "@/lib/store";
import {
  explainCall,
  outcomeOf,
  prescriptionFor,
  type Outcome,
  type Tone,
} from "@/lib/outcome";
import { RETRY_MAX_ATTEMPTS } from "@/lib/schedule";

type Filter = "all" | Outcome;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "taken", label: "Taken" },
  { key: "not_taken", label: "Not taken" },
  { key: "no_answer", label: "No answer" },
];

const IST = "Asia/Kolkata";
const when = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: IST, ...opts });

function title(c: CallRecord) {
  if (c.medicines.length === 0) return "Reminder call";
  const first = c.medicines[0].split(" (")[0];
  return c.medicines.length > 1 ? `${first} +${c.medicines.length - 1}` : first;
}

const TONE_DOT: Record<Tone, string> = {
  good: "bg-emerald-500",
  bad: "bg-coral",
  warn: "bg-amber",
  wait: "bg-fg/40",
};
const TONE_BANNER: Record<Tone, string> = {
  good: "bg-brand",
  bad: "bg-danger",
  warn: "bg-warn",
  wait: "glass",
};

function CallCard({
  call,
  selected,
  onSelect,
}: {
  call: CallRecord;
  selected: boolean;
  onSelect: () => void;
}) {
  const info = explainCall(call);
  return (
    <div className="relative">
      {/* Outside the masked card so the notch doesn't clip it. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1.5 right-1.5 z-10 h-9 w-9 rounded-full flex items-center justify-center ${
          selected ? "bg-ink text-lime" : "btn-glass"
        }`}
      >
        <ArrowUpRight size={16} />
      </span>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`notch w-full h-full text-left rounded-card p-5 min-h-[208px] flex flex-col transition-transform hover:-translate-y-0.5 ${
          selected ? "bg-brand" : "glass"
        }`}
      >
        <Orb
          hhmm={call.scheduled_time || "12:00"}
          size={56}
          className="h-14 w-14 drop-shadow-lg"
        />

        <p className="mt-4 text-xl font-semibold leading-tight">
          {title(call)}
        </p>
        <p
          className={`mt-1 text-sm ${selected ? "text-ink/70" : "text-fg/60"}`}
        >
          Called{" "}
          {when(call.triggered_at, {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
          })}
          {call.attempt > 1 && ` (try ${call.attempt})`}
        </p>

        <span className="mt-auto pt-4 inline-flex items-center gap-2 self-start text-sm font-semibold">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${selected ? "bg-ink/10" : "chip"}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${selected ? "bg-ink" : TONE_DOT[info.tone]}`}
              aria-hidden="true"
            />
            {info.headline}
          </span>
        </span>
      </button>
    </div>
  );
}

function Row({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="chip h-10 w-10 rounded-2xl flex items-center justify-center shrink-0">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-sm text-fg/55">{label}</p>
        <div className="font-semibold leading-snug">{children}</div>
      </div>
    </div>
  );
}

function Report({ call }: { call?: CallRecord }) {
  if (!call) {
    return (
      <div className="glass-strong rounded-card p-6 min-h-[240px] flex flex-col justify-center">
        <h2 className="text-2xl font-semibold">Call report</h2>
        <p className="mt-2 text-fg/60">
          Pick a call to see when we called, what she answered, and what to do
          next.
        </p>
      </div>
    );
  }
  const info = explainCall(call);
  const concern =
    call.health_concern && call.health_concern !== "none"
      ? call.health_concern
      : null;
  const mins = call.duration_seconds
    ? `${Math.floor(call.duration_seconds / 60)}m ${call.duration_seconds % 60}s`
    : null;

  return (
    <div className="glass-strong rounded-card p-5 sm:p-6">
      <h2 className="text-2xl font-semibold">Call report</h2>

      <div className={`mt-4 rounded-3xl p-4 ${TONE_BANNER[info.tone]}`}>
        <p className="text-lg font-semibold leading-tight">{info.headline}</p>
        <p
          className={`mt-1 text-[15px] leading-snug ${info.tone === "wait" ? "text-fg/70" : "text-ink/80"}`}
        >
          {info.action}
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <Row icon={<ClockIcon size={20} />} label="When we called">
          {when(call.triggered_at, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
          <br />
          at {when(call.triggered_at, {
            hour: "numeric",
            minute: "2-digit",
          })}{" "}
          India time
          {call.attempt > 1 && (
            <span className="block text-sm font-medium text-fg/60">
              Try {call.attempt} of {RETRY_MAX_ATTEMPTS}, after she missed the
              earlier call
            </span>
          )}
        </Row>
        <Row icon={<PhoneIcon size={20} />} label="Did she pick up?">
          {info.pickedUp}
          {mins && info.pickedUp === "Yes" && (
            <span className="text-fg/60 font-medium"> (talked for {mins})</span>
          )}
        </Row>
        <Row icon={<ChatIcon size={20} />} label="What she answered">
          {info.answer}
        </Row>
        <Row icon={<ShieldIcon size={20} />} label="Did it go as planned?">
          {info.verdict}
        </Row>
      </div>

      {concern && (
        <p className="mt-5 flex gap-2 rounded-2xl bg-danger px-3.5 py-3 text-sm font-semibold">
          <AlertIcon size={18} className="shrink-0 mt-px" />
          She mentioned a health concern: {concern}
        </p>
      )}

      <div className="mt-5 glass rounded-3xl p-4">
        <p className="font-semibold">Medicines we asked about</p>
        <ul className="mt-3 space-y-3">
          {call.medicines.length === 0 && (
            <li className="text-fg/60">Not recorded.</li>
          )}
          {call.medicines.map((m) => {
            const p = prescriptionFor(m);
            return (
              <li key={m} className="flex gap-2.5">
                {info.tone === "good" ? (
                  <span className="mt-0.5 h-5 w-5 rounded-full bg-brand !shadow-none flex items-center justify-center shrink-0">
                    <CheckIcon size={11} />
                  </span>
                ) : (
                  <span className="chip mt-0.5 h-5 w-5 rounded-full flex items-center justify-center shrink-0 text-fg/60">
                    <PillIcon size={12} />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">
                    {p.label}
                    {p.dosage && (
                      <span className="font-medium text-fg/60">
                        , {p.dosage}
                      </span>
                    )}
                  </p>
                  {p.notes && (
                    <p className="text-sm text-fg/55 leading-snug">{p.notes}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {call.call_summary && (
        <div className="mt-3 glass rounded-3xl p-4">
          <p className="font-semibold">Call summary</p>
          <p className="mt-1 text-[15px] leading-relaxed text-fg/75">
            {call.call_summary}
          </p>
        </div>
      )}

      {(call.recording_url || call.transcript) && (
        <div className="mt-3 flex flex-col gap-2">
          {call.recording_url && (
            <a
              href={call.recording_url}
              target="_blank"
              rel="noreferrer"
              className="btn-glass px-4 py-3 text-sm font-semibold"
            >
              <PlayIcon size={18} /> Listen to the call
            </a>
          )}
          {call.transcript && (
            <details className="glass rounded-3xl p-4">
              <summary className="cursor-pointer text-sm font-semibold">
                Read the transcript
              </summary>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg/70 max-h-64 overflow-y-auto">
                {call.transcript}
              </p>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

export function CallsBoard({
  calls,
  initialCount = 6,
  seeAllHref,
  initialCallId,
}: {
  calls: CallRecord[];
  initialCount?: number;
  seeAllHref?: string;
  initialCallId?: string;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [count, setCount] = useState(initialCount);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    calls.some((c) => c.call_id === initialCallId)
      ? initialCallId
      : calls[0]?.call_id,
  );
  const panelRef = useRef<HTMLDivElement>(null);

  const counts: Record<Filter, number> = {
    all: calls.length,
    taken: 0,
    not_taken: 0,
    no_answer: 0,
    pending: 0,
  };
  for (const c of calls) counts[outcomeOf(c)]++;

  const filtered =
    filter === "all" ? calls : calls.filter((c) => outcomeOf(c) === filter);
  const visible = filtered.slice(0, count);
  const selected = calls.find((c) => c.call_id === selectedId);

  function select(id: string) {
    setSelectedId(id);
    // Below xl the report sits under the grid, so bring it into view.
    if (window.matchMedia("(max-width: 1279px)").matches) {
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      panelRef.current?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_400px] gap-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-2xl font-semibold">
            Calls{" "}
            <span className="text-base font-medium text-fg/50 ml-1">
              {filtered.length}
            </span>
          </h2>
          <div
            className="flex gap-2 overflow-x-auto scroll-hide -mx-1 px-1 py-1"
            role="group"
            aria-label="Filter calls"
          >
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => {
                  setFilter(f.key);
                  setCount(initialCount);
                }}
                className="btn-glass px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                {f.label}
                <span className="opacity-55">{counts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {calls.length === 0 ? (
          <div className="glass rounded-card p-8 text-fg/65">
            No calls yet. They appear here as soon as the first scheduled call
            goes out.
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass rounded-card p-8 text-fg/65">
            No calls match this filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
            {visible.map((c) => (
              <CallCard
                key={c.call_id}
                call={c}
                selected={c.call_id === selectedId}
                onSelect={() => select(c.call_id)}
              />
            ))}
          </div>
        )}

        <div className="mt-5 flex gap-3">
          {seeAllHref
            ? filtered.length > visible.length && (
                <Link
                  href={seeAllHref}
                  className="btn-glass px-5 py-3 text-sm font-semibold"
                >
                  See all {calls.length} calls
                </Link>
              )
            : filtered.length > visible.length && (
                <button
                  type="button"
                  onClick={() => setCount((n) => n + 12)}
                  className="btn-glass px-5 py-3 text-sm font-semibold"
                >
                  Show more
                </button>
              )}
        </div>
      </div>

      <div ref={panelRef} className="xl:sticky xl:top-6 self-start scroll-mt-4">
        <Report call={selected} />
      </div>
    </div>
  );
}
