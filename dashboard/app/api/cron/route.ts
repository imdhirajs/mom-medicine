import { NextRequest, NextResponse } from "next/server";
import { dueMedicinesAt, timeLabelFor, nowInIST, reminderIdFor } from "@/lib/schedule";
import { createPhoneCall } from "@/lib/retell";
import { appendCall } from "@/lib/store";
import { appendSheetRow, nowIST } from "@/lib/sheets";

export const maxDuration = 60;

// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Each of the 4 cron
// entries in vercel.json points at this route with a ?slot=HH:MM matching
// its own target time -- Hobby-plan cron timing is only guaranteed within
// the hour, so we trust the slot param (what SHOULD run), not wall-clock time.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const slot = req.nextUrl.searchParams.get("slot");
  if (!slot) {
    return NextResponse.json({ error: "missing slot param" }, { status: 400 });
  }

  const today = nowInIST();
  const due = dueMedicinesAt(slot, today);

  if (due.length === 0) {
    return NextResponse.json({ ok: true, slot, triggered: false, reason: "nothing due" });
  }

  const medicineList = due
    .map((m) => `${m.name} -- ${m.dosage}${m.notes ? ` (${m.notes})` : ""}`)
    .join("; ");

  const call = await createPhoneCall({
    fromNumber: process.env.RETELL_FROM_NUMBER!,
    toNumber: process.env.MOM_PHONE_NUMBER!,
    agentId: process.env.RETELL_AGENT_ID!,
    dynamicVariables: {
      medicine_list: medicineList,
      time_label: timeLabelFor(slot),
    },
  });

  await appendCall({
    call_id: call.call_id,
    reminder_id: reminderIdFor(today, slot),
    attempt: 1,
    triggered_at: new Date().toISOString(),
    scheduled_time: slot,
    medicines: due.map((m) => m.name),
    medicine_text: medicineList,
    status: "triggered",
  });

  await appendSheetRow([
    call.call_id,
    nowIST(),
    slot,
    due.map((m) => m.name).join(", "),
    "triggered",
    "", "", "", "", "", "",
  ]);

  return NextResponse.json({ ok: true, slot, triggered: true, call_id: call.call_id });
}
