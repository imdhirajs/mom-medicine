import type { CallRecord } from "@/lib/store";
import { MEDICINES } from "@/lib/schedule";

// Development-only stand-in for the Blob store, used when BLOB_READ_WRITE_TOKEN
// is missing locally. Never used in production (see getAllCalls).

const SLOT_MEDS: Record<string, string[]> = {};
for (const m of MEDICINES) (SLOT_MEDS[m.time] ??= []).push(m.name);

const SUMMARIES = [
  "Subha confirmed she took her tablets and sounded cheerful.",
  "She had just finished lunch and took the tablets while on the call.",
  "Said she would take them in a few minutes; confirmed before the call ended.",
  "She took them and mentioned a slight headache this morning.",
];

const TRANSCRIPTS: Record<string, string> = {
  cheerful: `AI Assistant: नमस्ते Subha जी, मैंने आपको दवाई याद दिलाने के लिए call किया था। कृपया दवाई समय पर ले लीजिए। कोई सवाल हो तो बता दीजिए।
Subha (Mom): नमस्ते बेटा! हाँ, मैंने अभी-अभी पानी के साथ गोली ले ली है।
AI Assistant: ठीक है, बहुत अच्छा। अपना ख्याल रखिएगा। नमस्ते।`,
  after_lunch: `AI Assistant: नमस्ते Subha जी, मैंने आपको दोपहर की दवाई याद दिलाने के लिए call किया था। कृपया दवाई समय पर ले लीजिए।
Subha (Mom): हाँ, लंच अभी खत्म किया है। हाथ में ही दवाई है, अभी ले रही हूँ।
AI Assistant: ठीक है, बहुत अच्छा। समय पर ले लीजिए। नमस्ते।`,
  in_minutes: `AI Assistant: नमस्ते Subha जी, मैंने आपको दवाई याद दिलाने के लिए call किया था।
Subha (Mom): हाँ, बस चाय पी रही हूँ। 5 मिनट में ले लेती हूँ।
AI Assistant: ठीक है, कृपया चाय के तुरंत बाद दवाई जरूर ले लीजिए। नमस्ते।`,
  headache: `AI Assistant: नमस्ते Subha जी, मैंने आपको सुबह की दवाई याद दिलाने के लिए call किया था।
Subha (Mom): हाँ दवाई तो ले ली, लेकिन सुबह से थोड़ा सिर भारी लग रहा है।
AI Assistant: ठीक है, मैंने नोट कर लिया है और आपके बेटे को इस बारे में बता दूँगी। आप आराम कीजिए।`,
  not_yet: `AI Assistant: नमस्ते Subha जी, मैंने आपको दवाई याद दिलाने के लिए call किया था। कृपया दवाई समय पर ले लीजिए।
Subha (Mom): नहीं, अभी नहीं ली है। थोड़ी देर बाद लूँगी।
AI Assistant: कृपया समय पर दवाई ले लीजिए, यह सेहत के लिए जरूरी है। नमस्ते।`,
};

export function sampleCalls(): CallRecord[] {
  const calls: CallRecord[] = [];
  const slots = ["07:00", "09:00", "14:00", "22:00"];
  const nowMs = Date.now();
  let n = 0;

  for (let day = 0; day < 14; day++) {
    for (const slot of slots) {
      const [h, m] = slot.split(":").map(Number);
      const at = new Date(nowMs - day * 86400000);
      at.setUTCHours(h - 5, m - 30, 0, 0);
      if (at.getTime() > nowMs) continue;
      n++;
      const roll = (n * 37) % 11;
      const base: CallRecord = {
        call_id: `sample_${n}`,
        reminder_id: `sample_${day}_${slot}`,
        attempt: 1,
        triggered_at: at.toISOString(),
        scheduled_time: slot,
        medicines: (SLOT_MEDS[slot] ?? []).slice(0, 3),
        medicine_text: (SLOT_MEDS[slot] ?? []).join("; "),
        status: "analyzed",
        duration_seconds: 40 + ((n * 13) % 70),
        recording_url: "/audio/sample-call.wav",
      };
      if (roll === 3) {
        calls.push({
          ...base,
          status: "escalated",
          confirmed: "no",
          call_summary: "She said she had not taken them yet and would do it after tea.",
          transcript: TRANSCRIPTS.not_yet,
        });
      } else if (roll === 7) {
        calls.push({
          ...base,
          status: "escalated",
          disconnection_reason: "dial_no_answer",
          duration_seconds: 0,
          recording_url: undefined,
        });
        calls.push({
          ...base,
          call_id: `sample_${n}_r`,
          attempt: 2,
          triggered_at: new Date(at.getTime() + 15 * 60000).toISOString(),
          confirmed: "yes",
          call_summary: "She picked up on the retry and confirmed she took them.",
          transcript: TRANSCRIPTS.cheerful,
          recording_url: "/audio/sample-call.wav",
        });
      } else {
        const concern = roll === 5 ? "mild headache" : undefined;
        calls.push({
          ...base,
          confirmed: "yes",
          health_concern: concern,
          call_summary: SUMMARIES[n % SUMMARIES.length],
          transcript:
            concern
              ? TRANSCRIPTS.headache
              : n % 3 === 0
              ? TRANSCRIPTS.cheerful
              : n % 3 === 1
              ? TRANSCRIPTS.after_lunch
              : TRANSCRIPTS.in_minutes,
        });
      }
    }
  }
  return calls.sort(
    (a, b) =>
      new Date(b.triggered_at).getTime() - new Date(a.triggered_at).getTime(),
  );
}
