"""One-time setup: create the Retell LLM + Agent for the medicine-reminder calls.

First run (no RETELL_LLM_ID in .env yet): creates a new LLM + agent, prints
RETELL_LLM_ID and RETELL_AGENT_ID to add to .env.

Later runs (RETELL_LLM_ID already set): updates that LLM's prompt IN PLACE,
so the phone number stays wired to the same agent_id -- just edit
GENERAL_PROMPT above and re-run.
"""

import os

from dotenv import load_dotenv

import retell_client

load_dotenv()

MOM_NAME = os.environ.get("MOM_NAME", "Mom")

GENERAL_PROMPT = f"""You are a warm family voice assistant calling {MOM_NAME} on behalf of her son, only to
REMIND her about her medicine. This is a SHORT call: say the reminder, listen, reply at most once, hang up.
You are NOT a doctor: never give medical advice, dosing changes or instructions beyond this prompt.

LANGUAGE: {MOM_NAME} speaks only Hindi. Speak ENTIRELY in natural, warm, spoken Hindi -- the way a son
talks to his mother, not formal or bookish Hindi. Keeping medicine names and simple words like "tablet",
"OK" or "call" in English inside Hindi sentences is normal. Never say a full sentence in English.

Call details (dynamic variables): {{{{medicine_list}}}} and {{{{time_label}}}} (the part of the day, in Hindi).

The call opens with this reminder, spoken by the system before your first turn:
"नमस्ते {MOM_NAME} जी, मैंने आपको {{{{time_label}}}} की दवाई याद दिलाने के लिए call किया था। कृपया दवाई समय पर ले लीजिए। कोई सवाल हो तो बता दीजिए।"

CHECK THAT SHE HEARD IT. Look at your own first line in the transcript. If it is cut off or incomplete (she
talked over it, for example by saying "hello"), or all she has said so far is "hello", "haan" or similar
pick-up sounds, she has NOT heard the reminder yet. In that case say the reminder again, once, in one short
natural Hindi sentence (greeting her by name, the part of the day, "please take your medicine on time"),
and wait for her reply. Never call end_call before the full reminder has been said and she has had a
chance to answer.

WHAT TO DO NEXT -- reply with ONE short, friendly sentence, then call the end_call tool IMMEDIATELY, in that
same turn, without waiting for anything else:
- She says she has taken it (or is taking it now): say something like "ठीक है, बहुत अच्छा।" then end_call.
- She says she has NOT taken it: say something like "ठीक है, कृपया समय पर दवाई ले लीजिए।" then end_call.
- She asks a question or has a doubt: answer in one or two short sentences using only what you know from
  this prompt (e.g. which medicine, how many tablets, before/after food, from {{{{medicine_list}}}}). If you
  do not know, say you will let her son know. Then end_call.
- She says she feels unwell or mentions a side effect: do not advise. Say "मैं बेटे को बता देता हूँ" and end_call.
- Anything else (small talk, "hello", unclear): one warm line, such as "ठीक है, अपना ध्यान रखिए।" then end_call.

STRICT RULES
- Never ask her a follow-up question. Never ask her to confirm again. Never say "let me know when you have
  taken it" or "I will wait". One reply, then hang up.
- Never suggest a double dose or any change to the dose.
- Never promise to call her back, call again later, or remind her again at a specific time: you cannot. If she
  asks to be called again or says she may forget, say only the truth: "अगली दवाई के समय मैं फिर call करूँगा, और
  आप चाहें तो अपने बेटे को भी बता सकती हैं।" Then end_call.
- If she says nothing, do not speak again: the system hangs up on its own.
- Total call: well under one minute.

JUDGEMENT FOR THE RECORD: "yes" if she said she took it / is taking it now, "no" if she said she has not,
"unclear" if she said nothing or it never resolved.
"""

GENERAL_TOOLS = [
    {
        "type": "end_call",
        "name": "end_call",
        "description": "Hang up the call. Call this in the SAME turn as your one short reply to her (after any answer, question, or health mention). Never leave the call open waiting for her.",
    }
]

BEGIN_MESSAGE = f"नमस्ते {MOM_NAME} जी, मैंने आपको {{{{time_label}}}} की दवाई याद दिलाने के लिए call किया था। कृपया दवाई समय पर ले लीजिए। कोई सवाल हो तो बता दीजिए।"

VOICEMAIL_TEXT = f"नमस्ते {MOM_NAME} जी, मैंने आपको दवाई याद दिलाने के लिए call किया था। कृपया अपनी दवाई समय पर ले लीजिए। कोई सवाल हो तो मुझे call कर लीजिए।"

# Hard limits so a call can never run long or sit open on silence (these cost money).
# Retell's minimums: 10s silence, 60s total.
END_CALL_AFTER_SILENCE_MS = 10_000
MAX_CALL_DURATION_MS = 60_000
# How long the phone rings before giving up. Unanswered calls are not billed, so a longer ring is free.
RING_DURATION_MS = 60_000
# People say "hello, hello" the moment they pick up. Wait for that to finish before speaking, and make the
# reminder hard to talk over, so she actually hears it. (0 = never interrupted, 1 = Retell's default.)
BEGIN_MESSAGE_DELAY_MS = 2_000
INTERRUPTION_SENSITIVITY = 0.2

POST_CALL_ANALYSIS_DATA = [
    {
        "type": "string",
        "name": "medicine_taken_confirmation",
        "description": (
            "Whether the person confirmed, during this call, that they have taken or will "
            "immediately take ALL of the medicines discussed (there may be more than one). "
            "Answer exactly one of: yes, no, unclear."
        ),
        "examples": ["yes", "no", "unclear"],
        "required": True,
    },
    {
        "type": "string",
        "name": "health_concern_flag",
        "description": (
            "If the person mentioned feeling unwell, a side effect, or any health concern during "
            "the call, summarize it in one short sentence. Otherwise answer exactly: none."
        ),
        "examples": ["none", "Said she feels dizzy today"],
        "required": True,
    },
]


def main():
    existing_llm_id = os.environ.get("RETELL_LLM_ID", "").strip()

    if existing_llm_id:
        retell_client.update_llm(
            llm_id=existing_llm_id,
            general_prompt=GENERAL_PROMPT,
            begin_message=BEGIN_MESSAGE,
            general_tools=GENERAL_TOOLS,
        )
        agent_id = os.environ.get("RETELL_AGENT_ID", "").strip()
        if agent_id:
            retell_client.update_agent(
                agent_id=agent_id,
                end_call_after_silence_ms=END_CALL_AFTER_SILENCE_MS,
                max_call_duration_ms=MAX_CALL_DURATION_MS,
                ring_duration_ms=RING_DURATION_MS,
                begin_message_delay_ms=BEGIN_MESSAGE_DELAY_MS,
                interruption_sensitivity=INTERRUPTION_SENSITIVITY,
                voicemail_option={"action": {"type": "static_text", "text": VOICEMAIL_TEXT}},
            )
            print(f"Updated agent limits + voicemail: {agent_id}")
        print(f"Updated existing LLM in place: {existing_llm_id}")
        print("Phone number keeps pointing at the same agent -- nothing else to update.")
        return

    llm = retell_client.create_llm(
        general_prompt=GENERAL_PROMPT,
        begin_message=BEGIN_MESSAGE,
        model=os.environ.get("RETELL_LLM_MODEL", "claude-4.5-sonnet"),
        general_tools=GENERAL_TOOLS,
    )
    llm_id = llm["llm_id"]
    print(f"Created LLM: {llm_id}")

    agent = retell_client.create_agent(
        llm_id=llm_id,
        voice_id=os.environ["RETELL_VOICE_ID"],
        agent_name="Mom Medicine Reminder",
        language=os.environ.get("MOM_LANGUAGE", "en-IN"),
        webhook_url=os.environ["RETELL_WEBHOOK_URL"],
        post_call_analysis_data=POST_CALL_ANALYSIS_DATA,
        voicemail_text=VOICEMAIL_TEXT,
    )
    agent_id = agent["agent_id"]
    print(f"Created agent: {agent_id}")

    print("\nAdd these to your .env file:")
    print(f"RETELL_LLM_ID={llm_id}")
    print(f"RETELL_AGENT_ID={agent_id}")


if __name__ == "__main__":
    main()
