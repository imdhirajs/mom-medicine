// Push notification to the project owner via ntfy.sh -- free, no account/API
// key needed. If NTFY_TOPIC isn't set, this silently no-ops (same pattern as
// lib/sheets.ts), so it's safe to deploy before the owner has subscribed.
export async function notifyOwner(message: string): Promise<void> {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;

  await fetch(`https://ntfy.sh/${topic}`, {
    method: "POST",
    headers: {
      Title: "Mom Medicine -- please check on her",
      Priority: "urgent",
      Tags: "warning",
    },
    body: message,
  });
}
