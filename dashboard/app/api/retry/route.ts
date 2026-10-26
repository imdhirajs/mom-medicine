import { NextRequest, NextResponse } from "next/server";
import { timeLabelFor, RETRY_MAX_ATTEMPTS, RETRY_INTERVAL_MINUTES } from "@/lib/schedule";
import { createPhoneCall } from "@/lib/retell";
import {
  appendCall,
  getAllCalls,
  hasNotifiedReminder,
  markReminderNotified,
  NO_ENGAGEMENT_REASONS,
  type CallRecord,
} from "@/lib/store";
import { appendSheetRow, nowIST } from "@/lib/sheets";
import { notifyOwner } from "@/lib/notify";

export const maxDuration = 60;

// Retry policy (RETRY_MAX_ATTEMPTS / RETRY_INTERVAL_MINUTES) lives in
// lib/schedule.ts so the dashboard UI can show the same expectations. On a
// true no-answer (she never engaged at all), retry until RETRY_MAX_ATTEMPTS
// is reached, RETRY_INTERVAL_MINUTES apart, then give up and notify the owner
// once. Requires Vercel Pro (this route is invoked every 5 minutes -- Hobby's
// cron can't run more than once a day).
const RETRY_INTERVAL_MS = RETRY_INTERVAL_MINUTES * 60 * 1000;
const STALE_CUTOFF_MS = 6 * 60 * 60 * 1000; // ignore anything this old (e.g. after an outage)

// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`, same as /api/cron.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const calls = await getAllCalls();

  const byReminder = new Map<string, CallRecord[]>();
  for (const c of calls) {
    if (!c.reminder_id) continue; // pre-retry-feature calls have nothing to group on
    const arr = byReminder.get(c.reminder_id) ?? [];
    arr.push(c);
    byReminder.set(c.reminder_id, arr);
  }

  const now = Date.now();
  const actions: { reminder_id: string; action: string; attempt?: number }[] = [];

  for (const [reminderId, attempts] of byReminder) {
    attempts.sort((a, b) => a.attempt - b.attempt);
    const latest = attempts[attempts.length - 1];

    // She gave a real answer (even "no") -- that's a resolved call, not a missed one.
    if (latest.confirmed === "yes" || latest.confirmed === "no") continue;
    // Call hasn't ended yet, or ended for a reason that isn't "never answered".
    if (!latest.disconnection_reason || !NO_ENGAGEMENT_REASONS.has(latest.disconnection_reason)) continue;

    const elapsedMs = now - new Date(latest.triggered_at).getTime();
    if (elapsedMs < RETRY_INTERVAL_MS) continue; // not due for the next step yet
    if (elapsedMs > STALE_CUTOFF_MS) continue; // too old -- don't act on it

    if (latest.attempt < RETRY_MAX_ATTEMPTS) {
      const call = await createPhoneCall({
        fromNumber: process.env.RETELL_FROM_NUMBER!,
        toNumber: process.env.MOM_PHONE_NUMBER!,
        agentId: process.env.RETELL_AGENT_ID!,
        dynamicVariables: {
          medicine_list: latest.medicine_text,
          time_label: timeLabelFor(latest.scheduled_time),
        },
      });

      const nextAttempt = latest.attempt + 1;
      await appendCall({
        call_id: call.call_id,
        reminder_id: reminderId,
        attempt: nextAttempt,
        triggered_at: new Date().toISOString(),
        scheduled_time: latest.scheduled_time,
        medicines: latest.medicines,
        medicine_text: latest.medicine_text,
        status: "triggered",
      });
      await appendSheetRow([
        call.call_id,
        nowIST(),
        latest.scheduled_time,
        latest.medicines.join(", "),
        `retry ${nextAttempt}`,
        "", "", "", "", "", "",
      ]);
      actions.push({ reminder_id: reminderId, action: "retried", attempt: nextAttempt });
    } else {
      if (await hasNotifiedReminder(reminderId)) continue;
      await notifyOwner(
        `No answer after ${RETRY_MAX_ATTEMPTS} tries for the ${latest.scheduled_time} IST reminder ` +
          `(${latest.medicines.join(", ")}). Please check on her directly.`
      );
      await markReminderNotified(reminderId);
      actions.push({ reminder_id: reminderId, action: "notified" });
    }
  }

  return NextResponse.json({ ok: true, checked: byReminder.size, actions });
}
