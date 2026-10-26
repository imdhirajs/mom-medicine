// Mirrors ../schedule.json (built from Dr. Aastha Gupta's prescription, 14-10-2026).
// If the prescription changes, update both this file and schedule.json, then redeploy.

export type Recurrence =
  | { type: "daily" }
  | { type: "weekly"; days: string[] } // "Mon".."Sun"
  | { type: "alternate"; anchorDate: string } // "YYYY-MM-DD"
  | { type: "monthly"; dayOfMonth: number };

export interface Medicine {
  name: string;
  dosage: string;
  time: string; // "HH:MM" IST
  notes: string;
  recurrence: Recurrence;
}

export const MEDICINES: Medicine[] = [
  {
    name: "Thyronorm 25mcg (thyroid)",
    dosage: "1 tablet",
    time: "07:00",
    notes: "on an empty stomach with half a glass of water; nothing to eat for 3 hours before or 1 hour after",
    recurrence: { type: "weekly", days: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
  },
  {
    name: "Thyronorm 25mcg (thyroid, weekend dose)",
    dosage: "2 tablets",
    time: "07:00",
    notes: "same empty-stomach instructions as the weekday dose -- doctor-prescribed higher weekend dose",
    recurrence: { type: "weekly", days: ["Sat", "Sun"] },
  },
  {
    name: "Sugar and BP check",
    dosage: "measurement, not a pill",
    time: "07:00",
    notes: "fasting blood sugar and blood pressure, log it in the chart",
    recurrence: { type: "daily" },
  },
  {
    name: "Ignalis 100 (Sitagliptin, for blood sugar)",
    dosage: "1 tablet",
    time: "09:00",
    notes: "after breakfast",
    recurrence: { type: "daily" },
  },
  {
    name: "Mitiheme (iron)",
    dosage: "3 tablets",
    time: "14:00",
    notes: "after lunch",
    recurrence: { type: "daily" },
  },
  {
    name: "Febustat 20mg (Febuxostat, for uric acid)",
    dosage: "1 tablet",
    time: "14:00",
    notes: "after lunch",
    recurrence: { type: "daily" },
  },
  {
    name: "Centrum 50+ (multivitamin)",
    dosage: "1 tablet",
    time: "22:00",
    notes: "before sleep",
    recurrence: { type: "daily" },
  },
  {
    name: "Rosiflex Trio (joint support)",
    dosage: "1 tablet",
    time: "22:00",
    notes: "before sleep",
    recurrence: { type: "daily" },
  },
  {
    name: "Ecosprin AV 75/10 (aspirin + atorvastatin)",
    dosage: "1 capsule",
    time: "22:00",
    notes: "before sleep, every alternate day",
    recurrence: { type: "alternate", anchorDate: "2026-10-14" },
  },
  {
    name: "Stanlip 145mg (Fenofibrate, cholesterol)",
    dosage: "1 tablet",
    time: "22:00",
    notes: "before sleep, every alternate day",
    recurrence: { type: "alternate", anchorDate: "2026-10-14" },
  },
  {
    name: "D3 Must 60K (Vitamin D)",
    dosage: "1 tablet",
    time: "22:00",
    notes: "before sleep, once a month",
    recurrence: { type: "monthly", dayOfMonth: 14 },
  },
];

const WEEKDAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function isDueOn(recurrence: Recurrence, date: Date): boolean {
  switch (recurrence.type) {
    case "daily":
      return true;
    case "weekly":
      return recurrence.days.includes(WEEKDAY_ABBR[date.getDay()]);
    case "alternate": {
      const anchor = new Date(recurrence.anchorDate + "T00:00:00");
      const diffDays = Math.round((date.getTime() - anchor.getTime()) / 86400000);
      return diffDays % 2 === 0;
    }
    case "monthly":
      return date.getDate() === recurrence.dayOfMonth;
  }
}

/** Current date/time in IST (UTC+5:30), since the schedule times are IST. */
export function nowInIST(): Date {
  const utcMs = Date.now();
  return new Date(utcMs + 5.5 * 60 * 60 * 1000);
}

/** "YYYY-MM-DD" for an already-IST-shifted Date (e.g. from nowInIST()). */
export function istDateKey(istDate: Date): string {
  return istDate.toISOString().slice(0, 10);
}

/** Stable id grouping an original call with its retries: one per (date, slot). */
export function reminderIdFor(istDate: Date, slot: string): string {
  return `${istDateKey(istDate)}_${slot}`;
}

// Retry policy, shared by app/api/retry/route.ts and the dashboard UI so the
// two never disagree about how many attempts are expected.
export const RETRY_MAX_ATTEMPTS = 3; // 1 original call + 2 retries
export const RETRY_INTERVAL_MINUTES = 15;

export function dueMedicinesAt(timeHHMM: string, istDate: Date): Medicine[] {
  return MEDICINES.filter((m) => m.time === timeHHMM && isDueOn(m.recurrence, istDate));
}

/** Part of the day, in Hindi: it is spoken inside the call's Hindi opening line. */
export function timeLabelFor(hhmm: string): string {
  const hour = parseInt(hhmm.split(":")[0], 10);
  if (hour < 12) return "सुबह";
  if (hour < 17) return "दोपहर";
  if (hour < 21) return "शाम";
  return "रात";
}
