import type { CallRecord } from "@/lib/store";
import { MEDICINES, RETRY_INTERVAL_MINUTES, RETRY_MAX_ATTEMPTS } from "@/lib/schedule";

// Pure (no server imports) so client components can use it too.

export type Outcome = "taken" | "not_taken" | "no_answer" | "pending";

// Calls that never reached her, so they are retried and, after the last try, escalated to you.
// "inactivity" is deliberately NOT here: she picked up and heard the reminder, then stayed silent
// and the call hung up on its own. Re-calling would just burn credits on a reminder she already heard.
export const NO_ENGAGEMENT_REASONS = new Set([
  "dial_no_answer",
  "dial_busy",
  "dial_failed",
  "voicemail_reached",
]);

export function outcomeOf(c: CallRecord): Outcome {
  if (c.confirmed === "yes") return "taken";
  if (c.confirmed === "no") return "not_taken";
  if (c.status === "escalated" || c.status === "ended") return "no_answer";
  return "pending";
}

export type Tone = "good" | "bad" | "warn" | "wait";

export interface CallExplanation {
  headline: string; // one line: what happened
  pickedUp: "Yes" | "No" | "Not yet";
  answer: string; // her answer, in plain words
  verdict: string; // did it go as planned?
  action: string; // what you should do
  tone: Tone;
}

export function explainCall(c: CallRecord): CallExplanation {
  const outcome = outcomeOf(c);
  const noPickup = !!c.disconnection_reason && NO_ENGAGEMENT_REASONS.has(c.disconnection_reason);

  switch (outcome) {
    case "taken":
      return {
        headline: "She took her medicines",
        pickedUp: "Yes",
        answer: "Yes, she said she took them.",
        verdict: "As planned",
        action: "Nothing to do. All good.",
        tone: "good",
      };
    case "not_taken":
      return {
        headline: "She hasn't taken her medicines",
        pickedUp: "Yes",
        answer: "No, she said she hasn't taken them yet.",
        verdict: "Not as planned",
        action: "Check on her and remind her to take them.",
        tone: "bad",
      };
    case "no_answer":
      if (noPickup) {
        const lastTry = c.attempt >= RETRY_MAX_ATTEMPTS;
        return {
          headline: "She didn't pick up",
          pickedUp: "No",
          answer: "No answer.",
          verdict: "Not confirmed",
          action: lastTry
            ? `She didn't answer after ${RETRY_MAX_ATTEMPTS} tries and you were notified. Please call her.`
            : `We'll try again in ${RETRY_INTERVAL_MINUTES} minutes (try ${c.attempt} of ${RETRY_MAX_ATTEMPTS}).`,
          tone: lastTry ? "bad" : "warn",
        };
      }
      return {
        headline: "Her answer wasn't clear",
        pickedUp: "Yes",
        answer: "She picked up, but we couldn't tell if she took them.",
        verdict: "Not confirmed",
        action: "Give her a quick call to be sure.",
        tone: "warn",
      };
    default:
      return {
        headline: "Call in progress",
        pickedUp: "Not yet",
        answer: "Waiting for her answer.",
        verdict: "Pending",
        action: "Nothing to do yet.",
        tone: "wait",
      };
  }
}

/** What the prescription says for a medicine named on a call. */
export function prescriptionFor(name: string) {
  const m = MEDICINES.find((x) => x.name === name);
  return {
    label: name.split(" (")[0],
    detail: name.includes(" (") ? name.slice(name.indexOf("(") + 1, name.lastIndexOf(")")) : "",
    dosage: m?.dosage,
    notes: m?.notes,
  };
}
