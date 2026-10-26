"use client";

import { useEffect, useState } from "react";
import type { CallRecord } from "@/lib/store";
import { explainCall, prescriptionFor } from "@/lib/outcome";
import { RETRY_MAX_ATTEMPTS } from "@/lib/schedule";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  FileTextIcon,
  PhoneIcon,
  PillIcon,
  ShieldIcon,
} from "@/components/icons";
import { AudioPlayer } from "@/components/AudioPlayer";

interface CallDetailModalProps {
  call: CallRecord | null;
  onClose: () => void;
}

const IST = "Asia/Kolkata";
const when = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: IST, ...opts });

export function CallDetailModal({ call, onClose }: CallDetailModalProps) {
  const [liveTranscript, setLiveTranscript] = useState<string>("");
  const [loadingTranscript, setLoadingTranscript] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (call) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
      setLiveTranscript(call.transcript || "");

      // If transcript is empty and we have a call ID, fetch it
      if (!call.transcript && call.call_id && !call.call_id.startsWith("sample_")) {
        setLoadingTranscript(true);
        fetch(`/api/call/${call.call_id}`)
          .then((r) => r.json())
          .then((data) => {
            if (data.transcript) {
              setLiveTranscript(data.transcript);
            }
          })
          .catch(() => {})
          .finally(() => setLoadingTranscript(false));
      }
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [call, onClose]);

  if (!call) return null;

  const info = explainCall(call);
  const concern =
    call.health_concern && call.health_concern !== "none"
      ? call.health_concern
      : null;

  // Split transcript into turns if it has lines
  const transcriptToUse = liveTranscript || call.transcript || "";
  const transcriptLines = transcriptToUse
    ? transcriptToUse
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/70 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="glass-strong relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-white/10 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-white/10 text-fg/70">
                Call Inspection
              </span>
              {call.attempt > 1 ? (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber text-ink">
                  Retry attempt {call.attempt} of {RETRY_MAX_ATTEMPTS}
                </span>
              ) : (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-fg/70">
                  Scheduled Attempt 1
                </span>
              )}
            </div>
            <h2 id="call-modal-title" className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {when(call.triggered_at, {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
            </h2>
            <p className="text-sm text-fg/60 mt-0.5">
              Called at {when(call.triggered_at, { hour: "numeric", minute: "2-digit" })} IST •{" "}
              {call.scheduled_time} Slot
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="btn-glass p-2.5 rounded-full text-fg/70 hover:text-fg hover:scale-105 transition-transform shrink-0"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Status highlight banner */}
          <div
            className={`rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
              info.tone === "good"
                ? "bg-brand text-ink"
                : info.tone === "bad"
                ? "bg-danger text-ink"
                : info.tone === "warn"
                ? "bg-warn text-ink"
                : "glass"
            }`}
          >
            <div>
              <p className="text-lg sm:text-xl font-bold leading-tight">{info.headline}</p>
              <p className="mt-1 text-sm font-medium opacity-90">{info.action}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/15">
                <PhoneIcon size={14} />
                Picked up: {info.pickedUp}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/15">
                <ShieldIcon size={14} />
                {info.verdict}
              </span>
            </div>
          </div>

          {/* Health Alert banner if present */}
          {concern && (
            <div className="rounded-2xl bg-danger/20 border border-coral p-4 flex items-start gap-3">
              <AlertIcon size={22} className="text-coral shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-coral">Mother Mentioned a Health Concern</p>
                <p className="text-sm mt-0.5 text-fg/80">
                  During this call she reported: <strong className="text-fg">{concern}</strong>.
                  Please check in on her.
                </p>
              </div>
            </div>
          )}

          {/* SECTION 1: Call Recording (Player) */}
          <section aria-labelledby="audio-heading">
            <h3 id="audio-heading" className="text-sm font-semibold uppercase tracking-wider text-fg/60 mb-2.5 flex items-center gap-2">
              <PhoneIcon size={16} /> Call Recording
            </h3>
            {call.recording_url ? (
              <AudioPlayer
                src={call.recording_url}
                durationSeconds={call.duration_seconds}
                label={`Recording (${call.duration_seconds ? `${Math.floor(call.duration_seconds / 60)}m ${call.duration_seconds % 60}s` : "Audio"})`}
              />
            ) : (
              <div className="glass rounded-2xl p-4 text-sm text-fg/65 flex items-center gap-3">
                <span className="h-8 w-8 rounded-full bg-fg/10 flex items-center justify-center shrink-0">
                  <PhoneIcon size={16} className="text-fg/50" />
                </span>
                <span>
                  {info.pickedUp === "No"
                    ? "No audio recording available because the phone was not answered."
                    : "No audio recording available for this call."}
                </span>
              </div>
            )}
          </section>

          {/* SECTION 2: Call Discussion & Summary */}
          <section aria-labelledby="summary-heading">
            <h3 id="summary-heading" className="text-sm font-semibold uppercase tracking-wider text-fg/60 mb-2.5 flex items-center gap-2">
              <FileTextIcon size={16} /> What was discussed
            </h3>
            <div className="glass rounded-2xl p-4 sm:p-5">
              <p className="text-base leading-relaxed text-fg/90">
                {call.call_summary || info.answer}
              </p>
            </div>
          </section>

          {/* SECTION 3: Conversation Transcript */}
          {transcriptLines.length > 0 && (
            <section aria-labelledby="transcript-heading">
              <h3 id="transcript-heading" className="text-sm font-semibold uppercase tracking-wider text-fg/60 mb-2.5 flex items-center gap-2">
                <FileTextIcon size={16} /> Full Conversation Transcript
              </h3>
              <div className="glass rounded-2xl p-4 sm:p-5 space-y-3 max-h-72 overflow-y-auto">
                {transcriptLines.map((line, idx) => {
                  const isAI = line.startsWith("AI Assistant:") || line.startsWith("AI:") || line.startsWith("Assistant:");
                  const isMom = line.startsWith("Subha") || line.startsWith("Mom") || line.startsWith("User:");

                  let speaker = isAI ? "AI Assistant" : isMom ? "Subha (Mom)" : "Speaker";
                  let content = line;
                  if (line.includes(":")) {
                    const colonIdx = line.indexOf(":");
                    speaker = line.slice(0, colonIdx);
                    content = line.slice(colonIdx + 1).trim();
                  }

                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl text-sm leading-relaxed ${
                        isMom
                          ? "bg-white/10 dark:bg-white/10 border border-white/10 ml-3 sm:ml-6"
                          : "bg-brand/10 border border-lime/20 mr-3 sm:mr-6"
                      }`}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider mb-1 text-fg/60">
                        {speaker}
                      </p>
                      <p className="text-fg/90">{content}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* SECTION 4: Medicines Asked About */}
          <section aria-labelledby="meds-heading">
            <h3 id="meds-heading" className="text-sm font-semibold uppercase tracking-wider text-fg/60 mb-2.5 flex items-center gap-2">
              <PillIcon size={16} /> Medicines Checked
            </h3>
            <div className="glass rounded-2xl p-4 divide-y divide-white/10">
              {call.medicines.length === 0 ? (
                <p className="text-sm text-fg/60">No medicines listed for this slot.</p>
              ) : (
                call.medicines.map((m) => {
                  const p = prescriptionFor(m);
                  return (
                    <div key={m} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3">
                      <span
                        className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          info.tone === "good" ? "bg-brand text-ink" : "bg-white/10 text-fg/60"
                        }`}
                      >
                        {info.tone === "good" ? <CheckIcon size={12} /> : <PillIcon size={14} />}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">
                          {p.label}{" "}
                          {p.dosage && <span className="font-medium text-fg/60">• {p.dosage}</span>}
                        </p>
                        {p.notes && <p className="text-xs text-fg/60 mt-0.5">{p.notes}</p>}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* SECTION 5: Technical Details */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-fg/50 border-t border-white/10">
            <span>Call ID: {call.call_id}</span>
            {call.duration_seconds ? <span>Duration: {call.duration_seconds}s</span> : null}
            {call.disconnection_reason ? <span>End reason: {call.disconnection_reason}</span> : null}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-black/20 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn-glass px-5 py-2 text-sm font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
