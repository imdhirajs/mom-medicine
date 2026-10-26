import { NextRequest, NextResponse } from "next/server";
import { recordCallEnded, recordCallAnalyzed } from "@/lib/store";
import { appendSheetRow, nowIST } from "@/lib/sheets";

export async function POST(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (secret !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const event = body.event;
  const call = body.call ?? {};
  const callId: string | undefined = call.call_id;
  if (!callId) return NextResponse.json({ ok: true });

  if (event === "call_ended") {
    const disconnectionReason = call.disconnection_reason ?? "";
    const durationSeconds = call.duration_ms ? Math.round(call.duration_ms / 1000) : "";
    await recordCallEnded(callId, {
      disconnection_reason: call.disconnection_reason,
      duration_seconds: call.duration_ms ? Math.round(call.duration_ms / 1000) : undefined,
      recording_url: call.recording_url,
      started_at: call.start_timestamp ? new Date(call.start_timestamp).toISOString() : undefined,
    });
    await appendSheetRow([
      callId, nowIST(), "", "", "ended", "", "", "",
      disconnectionReason, durationSeconds, call.recording_url ?? "",
    ]);
  } else if (event === "call_analyzed") {
    const analysis = call.call_analysis ?? {};
    const custom = analysis.custom_analysis_data ?? {};
    const confirmed = (custom.medicine_taken_confirmation ?? "unclear") as "yes" | "no" | "unclear";
    const healthConcern = custom.health_concern_flag ?? "";
    const summary = analysis.call_summary ?? "";
    await recordCallAnalyzed(callId, {
      confirmed,
      health_concern: custom.health_concern_flag,
      call_summary: analysis.call_summary,
      transcript: call.transcript,
      recording_url: call.recording_url,
    });
    await appendSheetRow([
      callId, nowIST(), "", "", "analyzed", confirmed, healthConcern, summary,
      "", "", call.recording_url ?? "",
    ]);
  }

  return NextResponse.json({ ok: true });
}
