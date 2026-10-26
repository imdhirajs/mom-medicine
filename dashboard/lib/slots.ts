import { NO_ENGAGEMENT_REASONS, type CallRecord } from "@/lib/store";
import { dueMedicinesAt, nowInIST, istDateKey, RETRY_MAX_ATTEMPTS } from "@/lib/schedule";

export const SLOT_TIMES = ["07:00", "09:00", "14:00", "22:00"];

export type SlotState =
  | "taken"
  | "missed"
  | "retrying"
  | "notified"
  | "unclear"
  | "live"
  | "upcoming"
  | "late";

export interface Slot {
  time: string;
  label: string;
  minutes: number;
  medicines: string[];
  state: SlotState;
  detail: string;
  call?: CallRecord;
}

export function toClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function shortMedicineName(name: string): string {
  return name.split(" (")[0];
}

/** Minutes since midnight, IST. nowInIST() is already shifted, so read UTC fields. */
export function istMinutesNow(): number {
  const now = nowInIST();
  return now.getUTCHours() * 60 + now.getUTCMinutes();
}

export function getTodaySlots(calls: CallRecord[]): Slot[] {
  const now = nowInIST();
  const todayKey = istDateKey(now);
  const nowMinutes = istMinutesNow();
  const slots: Slot[] = [];

  for (const time of SLOT_TIMES) {
    const due = dueMedicinesAt(time, now);
    if (due.length === 0) continue;

    const minutes = parseInt(time.slice(0, 2), 10) * 60 + parseInt(time.slice(3), 10);
    const call = calls.find((c) => {
      if (c.scheduled_time !== time) return false;
      const triggeredIST = new Date(new Date(c.triggered_at).getTime() + 5.5 * 60 * 60 * 1000);
      return istDateKey(triggeredIST) === todayKey;
    });
    const noAnswer = !!call?.disconnection_reason && NO_ENGAGEMENT_REASONS.has(call.disconnection_reason);

    let state: SlotState;
    let detail: string;
    if (call?.confirmed === "yes") {
      state = "taken";
      detail = "She said she took them";
    } else if (call?.confirmed === "no") {
      state = "missed";
      detail = "She said she hasn't taken them";
    } else if (call && noAnswer && call.attempt < RETRY_MAX_ATTEMPTS) {
      state = "retrying";
      detail = `No answer, retry ${call.attempt} of ${RETRY_MAX_ATTEMPTS - 1} coming`;
    } else if (call && noAnswer) {
      state = "notified";
      detail = "No answer, you've been notified";
    } else if (call && (call.status === "ended" || call.status === "escalated")) {
      state = "unclear";
      detail = "No clear answer";
    } else if (call) {
      state = "live";
      detail = "Call in progress";
    } else if (minutes > nowMinutes) {
      state = "upcoming";
      detail = `Calls at ${toClock(time)}`;
    } else {
      state = "late";
      detail = "Call not placed yet";
    }

    slots.push({
      time,
      label: toClock(time),
      minutes,
      medicines: due.map((m) => shortMedicineName(m.name)),
      state,
      detail,
      call,
    });
  }
  return slots;
}
