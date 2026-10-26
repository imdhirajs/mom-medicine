import { put, list } from "@vercel/blob";
import { sampleCalls } from "@/lib/sample";
import { NO_ENGAGEMENT_REASONS } from "@/lib/outcome";

// Each webhook/cron event is written as its OWN blob (never mutating a shared
// file), so concurrent events for the same call can never race and clobber
// each other. getAllCalls() merges all events per call_id at read time.

export interface CallRecord {
  call_id: string;
  reminder_id: string; // groups an original call with its retries: "{date}_{slot}"
  attempt: number; // 1 = original scheduled call, 2+ = retries
  triggered_at: string; // ISO timestamp
  started_at?: string; // when the call actually began (from the Retell webhook); fallback for triggered_at
  scheduled_time: string; // "07:00" etc (IST)
  medicines: string[];
  medicine_text: string; // the exact "medicine_list" string sent to Retell, reused verbatim on retry
  status: "triggered" | "ended" | "analyzed" | "escalated";
  disconnection_reason?: string;
  confirmed?: "yes" | "no" | "unclear";
  health_concern?: string;
  call_summary?: string;
  transcript?: string;
  duration_seconds?: number;
  recording_url?: string;
}

type EventKind = "triggered" | "ended" | "analyzed";

async function writeEvent<T extends object>(callId: string, kind: EventKind, data: T) {
  await put(`data/events/${callId}/${kind}.json`, JSON.stringify(data), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function appendCall(record: CallRecord): Promise<void> {
  await writeEvent(record.call_id, "triggered", record);
}

export async function recordCallEnded(
  callId: string,
  patch: Pick<CallRecord, "disconnection_reason" | "duration_seconds" | "recording_url" | "started_at">
): Promise<void> {
  await writeEvent(callId, "ended", patch);
}

export async function recordCallAnalyzed(
  callId: string,
  patch: Pick<
    CallRecord,
    "confirmed" | "health_concern" | "call_summary" | "transcript" | "recording_url"
  >
): Promise<void> {
  await writeEvent(callId, "analyzed", patch);
}

export { NO_ENGAGEMENT_REASONS };

// Marks that the "she never answered after all retries" notification has
// already been sent for a given reminder_id, so the retry-check cron (which
// runs every few minutes) never sends it twice.
export async function hasNotifiedReminder(reminderId: string): Promise<boolean> {
  const { blobs } = await list({ prefix: `data/retries/${reminderId}/notified` });
  return blobs.length > 0;
}

export async function markReminderNotified(reminderId: string): Promise<void> {
  await put(`data/retries/${reminderId}/notified.json`, JSON.stringify({ notified_at: new Date().toISOString() }), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

import { MEDICINES } from "@/lib/schedule";

export const isSampleData = () =>
  !process.env.BLOB_READ_WRITE_TOKEN && !process.env.RETELL_API_KEY;

interface RetellRawCall {
  call_id: string;
  start_timestamp?: number;
  duration_ms?: number;
  call_status?: string;
  disconnection_reason?: string;
  recording_url?: string;
  transcript?: string;
  call_analysis?: {
    call_summary?: string;
    custom_analysis_data?: {
      medicine_taken_confirmation?: "yes" | "no" | "unclear";
      health_concern_flag?: string;
    };
  };
  retell_llm_dynamic_variables?: {
    medicine_list?: string;
    time_label?: string;
  };
}

async function fetchFromRetellAPI(): Promise<CallRecord[]> {
  const apiKey = process.env.RETELL_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await fetch("https://api.retellai.com/v3/list-calls", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ limit: 50 }),
      cache: "no-store",
    });

    if (!res.ok) return [];
    const data = await res.json();
    const items: RetellRawCall[] = data.items || [];

    const slotMedsMap: Record<string, string[]> = {};
    for (const m of MEDICINES) {
      (slotMedsMap[m.time] ??= []).push(m.name);
    }

    return items
      .filter((c) => !!c.start_timestamp)
      .map((c) => {
        const d = new Date(c.start_timestamp!);
        // Convert to IST to determine slot
        const totalMinutes =
          (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440;
        const istHour = totalMinutes / 60;

        let scheduled_time = "07:00";
        if (istHour >= 6 && istHour < 8.5) scheduled_time = "07:00";
        else if (istHour >= 8.5 && istHour < 12) scheduled_time = "09:00";
        else if (istHour >= 12 && istHour < 18) scheduled_time = "14:00";
        else scheduled_time = "22:00";

        const custom = c.call_analysis?.custom_analysis_data;
        const rawConf = custom?.medicine_taken_confirmation;
        const summary = c.call_analysis?.call_summary || "";

        let confirmed: "yes" | "no" | "unclear" = "unclear";
        if (rawConf === "yes" || rawConf === "no") {
          confirmed = rawConf;
        } else if (
          summary.toLowerCase().includes("acknowledged") ||
          summary.toLowerCase().includes("confirmed") ||
          summary.toLowerCase().includes("positive response")
        ) {
          confirmed = "yes";
        } else if (
          c.disconnection_reason === "dial_no_answer" ||
          c.disconnection_reason?.includes("permission_denied")
        ) {
          confirmed = "no";
        }

        const medicines =
          slotMedsMap[scheduled_time] ||
          (c.retell_llm_dynamic_variables?.medicine_list
            ? [c.retell_llm_dynamic_variables.medicine_list]
            : []);

        return {
          call_id: c.call_id,
          reminder_id: `live_${scheduled_time}`,
          attempt: 1,
          triggered_at: d.toISOString(),
          started_at: d.toISOString(),
          scheduled_time,
          medicines,
          medicine_text:
            c.retell_llm_dynamic_variables?.medicine_list || medicines.join("; "),
          status: "analyzed" as const,
          disconnection_reason: c.disconnection_reason,
          confirmed,
          health_concern: custom?.health_concern_flag,
          call_summary: summary,
          transcript: c.transcript,
          duration_seconds: c.duration_ms ? Math.round(c.duration_ms / 1000) : 0,
          recording_url: c.recording_url,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.triggered_at).getTime() - new Date(a.triggered_at).getTime(),
      );
  } catch (err) {
    console.error("Failed to fetch real calls from Retell:", err);
    return [];
  }
}

export async function getAllCalls(): Promise<CallRecord[]> {
  // 1. Try Vercel Blob if token is set
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { blobs } = await list({ prefix: "data/events/" });
      if (blobs.length > 0) {
        const byCall = new Map<string, Record<string, unknown>>();
        const results = await Promise.all(
          blobs.map(async (b) => {
            const res = await fetch(b.url, { cache: "no-store" });
            if (!res.ok) return null;
            const parts = b.pathname.split("/");
            const callId = parts[2];
            return { callId, data: (await res.json()) as Record<string, unknown> };
          }),
        );

        for (const r of results) {
          if (!r) continue;
          const existing = byCall.get(r.callId) ?? {};
          byCall.set(r.callId, { ...existing, ...r.data, call_id: r.callId });
        }

        const calls: CallRecord[] = Array.from(byCall.values()).map((c) => {
          const base = c as unknown as CallRecord;
          let status: CallRecord["status"] = base.status ?? "triggered";
          if (base.confirmed) {
            status = base.confirmed === "yes" ? "analyzed" : "escalated";
          } else if (base.disconnection_reason) {
            status = NO_ENGAGEMENT_REASONS.has(base.disconnection_reason)
              ? "escalated"
              : "ended";
          }
          return {
            ...base,
            status,
            medicines: Array.isArray(base.medicines) ? base.medicines : [],
            triggered_at:
              base.triggered_at ?? base.started_at ?? new Date(0).toISOString(),
            attempt: base.attempt ?? 1,
            reminder_id: base.reminder_id ?? "",
            medicine_text:
              base.medicine_text ?? base.medicines?.join("; ") ?? "",
          };
        });

        return calls.sort(
          (a, b) =>
            new Date(b.triggered_at).getTime() -
            new Date(a.triggered_at).getTime(),
        );
      }
    } catch (err) {
      console.warn("Blob fetch failed, falling back to Retell API:", err);
    }
  }

  // 2. Fetch directly from Retell API (real live calls!)
  if (process.env.RETELL_API_KEY) {
    const retellCalls = await fetchFromRetellAPI();
    if (retellCalls.length > 0) return retellCalls;
  }

  // 3. Fallback to sample calls only if no real keys are provided
  return sampleCalls();
}
