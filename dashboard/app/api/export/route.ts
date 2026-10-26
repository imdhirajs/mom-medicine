import { NextRequest, NextResponse } from "next/server";
import { getAllCalls } from "@/lib/store";

// Read-only export of all call records, protected by the same CRON_SECRET.
// Used for syncing to external stores (e.g. Google Sheets) on request.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const calls = await getAllCalls();
  return NextResponse.json({ calls });
}
