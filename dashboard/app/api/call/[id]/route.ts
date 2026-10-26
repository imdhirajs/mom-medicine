import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const apiKey = process.env.RETELL_API_KEY;

  if (!apiKey || !id) {
    return NextResponse.json({ error: "Missing API key or ID" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://api.retellai.com/v2/get-call/${id}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Call not found" }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json({
      transcript: data.transcript,
      recording_url: data.recording_url,
      summary: data.call_analysis?.call_summary,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
