"use client";

import Image from "next/image";
import Link from "next/link";
import type { Slot } from "@/lib/slots";
import { toClock } from "@/lib/slots";
import { CheckIcon, ClockIcon, FileTextIcon, PhoneIcon, PillIcon } from "@/components/icons";

interface DashboardBottomCardsProps {
  slots: Slot[];
  onSelectCall: (callId: string) => void;
}

export function DashboardBottomCards({ slots, onSelectCall }: DashboardBottomCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* CARD 1: Active Prescription with Kie AI 3D image */}
      <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 shadow-sm border border-black/5 dark:border-white/5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className="font-bold text-base text-fg">Active Prescription</h4>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-fg/70">
              Dr. Gupta
            </span>
          </div>
          <p className="text-xs text-fg/60">Prescribed on 14 Oct 2026</p>
          <div className="mt-2 text-xs font-semibold text-fg/80">
            7 active medications prescribed for thyroid, blood sugar & supplements.
          </div>
        </div>

        {/* Illustration & Action */}
        <div className="mt-4 flex flex-col items-center">
          <div className="relative w-28 h-28 my-1 flex items-center justify-center">
            <Image
              src="/img/rx-shield.png"
              alt="3D Prescription Shield"
              width={140}
              height={140}
              className="object-contain max-h-24 drop-shadow-md hover:scale-105 transition-transform"
            />
          </div>

          <Link
            href="/schedule"
            className="w-full text-center py-2.5 px-4 rounded-2xl bg-[#C4F23C] text-[#0E1317] font-extrabold text-xs shadow-sm hover:opacity-90 active:scale-95 transition-all"
          >
            View Full Schedule & Doses
          </Link>
        </div>
      </div>

      {/* CARD 2: Voice Telephony System */}
      <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 shadow-sm border border-black/5 dark:border-white/5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className="font-bold text-base text-fg">AI Voice Caller</h4>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-xs text-fg/60">Retell AI Telephony Agent</p>
        </div>

        <div className="space-y-2.5 my-3 bg-black/[0.02] dark:bg-white/[0.02] rounded-2xl p-3 border border-black/5 dark:border-white/5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-fg/55">Voice Persona:</span>
            <span className="font-bold text-fg">Saanvi (Hindi)</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-fg/55">Telephony Channel:</span>
            <span className="font-semibold text-emerald-500 dark:text-emerald-400 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Verified & Active
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-fg/55">Recipient Privacy:</span>
            <span className="font-semibold text-fg/75">Protected • Direct Line</span>
          </div>
        </div>

        <div className="flex gap-2">
          <Link
            href="/settings"
            className="flex-1 text-center py-2.5 px-3 rounded-2xl bg-black dark:bg-white text-white dark:text-black font-extrabold text-xs hover:opacity-90 transition-all"
          >
            Telephony Settings
          </Link>
        </div>
      </div>

      {/* CARD 3: Today's Routine Schedule List with Inspect Call */}
      <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 shadow-sm border border-black/5 dark:border-white/5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className="font-bold text-base text-fg">Today&apos;s Doses</h4>
            <span className="text-xs font-semibold text-fg/50">4 Slots</span>
          </div>
          <p className="text-xs text-fg/60 mb-2">Daily scheduled reminders</p>
        </div>

        <div className="space-y-2 divide-y divide-black/5 dark:divide-white/5">
          {slots.map((slot) => {
            const isTaken = slot.state === "taken";
            return (
              <div key={slot.time} className="pt-2 first:pt-0 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs tabular-nums text-fg">
                      {toClock(slot.time)}
                    </span>
                    <span className="text-[11px] text-fg/50">• {slot.label}</span>
                  </div>
                  <p className="text-[11px] text-fg/65 truncate">
                    {slot.medicines.map((m) => m.split(" (")[0]).join(", ")}
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-1.5">
                  {isTaken ? (
                    <span className="h-5 w-5 rounded-full bg-[#C4F23C] text-black flex items-center justify-center text-[10px] font-bold">
                      <CheckIcon size={10} />
                    </span>
                  ) : (
                    <span className="h-5 w-5 rounded-full bg-black/5 dark:bg-white/10 text-fg/50 flex items-center justify-center text-[10px]">
                      <ClockIcon size={10} />
                    </span>
                  )}

                  {slot.call ? (
                    <button
                      type="button"
                      onClick={() => onSelectCall(slot.call!.call_id)}
                      className="px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 text-fg/80 hover:bg-[#C4F23C] hover:text-black font-semibold text-[10px] transition-colors"
                    >
                      Inspect
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 text-right">
          <Link
            href="/history"
            className="text-xs font-bold text-fg/70 hover:text-fg underline inline-block"
          >
            View All Call Logs &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
