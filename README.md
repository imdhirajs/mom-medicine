# Mom Medicine Reminder

Calls your mother with a real voice conversation (via Retell AI + Claude) at each
scheduled medicine time, listens to her response, and alerts you if she doesn't
confirm or doesn't pick up.

## What's already built

- `retell_client.py` -- Retell API wrapper (create LLM, create agent, place call, get call)
- `setup_retell.py` -- one-time script that creates the Retell LLM + Agent with the
  reminder-call prompt (edit `GENERAL_PROMPT` in here to change what she's told/asked)
- `schedule_store.py` -- SQLite storage for the medicine schedule + call log
- `load_schedule.py` -- loads a schedule JSON file into the database
- `scheduler.py` -- long-running process that checks every minute and places the call
  when a medicine is due
- `webhook_server.py` -- FastAPI server that receives Retell's post-call results
  (did she confirm? did she even pick up?) and escalates to you if not
- `notify_fallback.py` -- sends you a free push notification (via ntfy.sh, no signup)
  when something needs your attention

## What you need to do (I can't verify your identity, pay, or generate secrets on your behalf)

I checked your Retell dashboard directly (you were already logged in). Notes from that:

- You already have an account with other agents on it (Aria, Alex, Slaq, two templates) and
  one existing number, `+1(620)553-8413`, already wired to the "Aria" agent as "Custom telephony."
  I didn't touch any of it -- this project should use its own new agent + number, not that one.
- Free trial balance: **$5.97**, no payment method on file yet.
- **Blocker: Retell requires identity verification (government ID, via a provider called
  Persona) before it will let you buy a number OR place any outbound call at all** -- this
  applies no matter which carrier/number you end up using. It popped up the moment I opened
  "Buy New Number." This is something only you can do (it wants your ID) -- I stopped there.
  Go to Phone Numbers -> "+" -> Buy New Number -> **Start Verification**, and complete it.
- **API Keys page exists and is empty** -- found it at Settings -> API Keys (not under
  "Account settings", which is personal profile only). I left the tab open on that exact page
  rather than generating a key myself. Click **+ Add Key** there, then paste the value into
  `.env` as `RETELL_API_KEY`.

### 1. After identity verification
- **Phone number** -- two options, both need verification done first:
  - *Buy New Number* in Retell: when the carrier choice appears, **pick Telnyx, not Twilio** --
    Telnyx-backed Retell numbers are confirmed to reach India; Twilio-backed ones cover a
    different ~15-country list that may not include it.
  - *Bring your own Twilio number* (you offered this): use "Connect to your number via SIP
    trunking" instead of "Buy New Number." You buy/own the Twilio number directly (Twilio
    definitely supports calling India), and point its SIP trunk at Retell. More setup steps,
    but gives you a number you already trust.
  Put whichever number you end up with into `.env` as `RETELL_FROM_NUMBER`.
- **Voice**: Build -> Voices -> browse the library, pick one that sounds warm and matches
  the language your mother is most comfortable in (English, Hindi, Bengali, etc. -- Retell's
  voice library spans multiple languages/accents). Copy its `voice_id` into `.env` as
  `RETELL_VOICE_ID`. Set `MOM_LANGUAGE` in `.env` to match (e.g. `en-IN`, `hi-IN`, `bn-IN`).
- Check the **Model dropdown** under Build -> LLM for the exact Claude model string Retell
  currently lists (e.g. `claude-4.5-sonnet`) and put that in `.env` as `RETELL_LLM_MODEL`.
  Retell bills the Claude usage as part of your Retell minutes -- no separate Anthropic key needed.

### 2. A public URL for the webhook (so Retell can tell you what happened on each call)
For testing from your Mac:
```bash
brew install ngrok   # if you don't have it
ngrok http 8000
```
Copy the `https://...ngrok-free.app` URL it prints, and set in `.env`:
```
RETELL_WEBHOOK_URL=https://<your-ngrok-id>.ngrok-free.app/retell-webhook
```
(For real day-to-day use later, this needs to run somewhere always-on instead of your
laptop + ngrok -- a $5/mo VPS or a small serverless deployment. Fine to skip that for now
and just get it working.)

### 3. Your mother's details and the real schedule
Fill in `.env`: `MOM_NAME`, `MOM_LANGUAGE`.

For `MOM_PHONE_NUMBER`: **start with your own number** (E.164 format, e.g. `+91XXXXXXXXXX`)
to test the whole flow safely before pointing it at her. Switch it to her number once
you're happy with how the calls sound and behave.

`schedule.json` is already built from her actual prescription (Dr. Aastha Gupta,
14-10-2026). Read the `_comment` field at the top before going live -- the clock times
(7am / 9am / 2pm / 10pm) are my assumptions mapped from the Rx's meal-relative timing
("after breakfast", "before sleep" etc.), not her real routine. Adjust `time` on each
entry to match when she actually eats/sleeps. Also worth deciding: her doctor's own
notes flag *Thyronorm (thyroid)* and *Mitiheme (iron)* specifically as the medicines
she's been missing -- if 4 calls/day feels like too much, those two are the ones worth
keeping; the vitamins/supplements at 22:00 are lower-stakes to drop or skip.

### 4. Your fallback notification
Pick any hard-to-guess topic name (e.g. `mom-meds-dhiraj-482x`), put it in `.env` as
`NTFY_TOPIC`, then install the free **ntfy** app (iOS/Android) or open
`https://ntfy.sh/<that-topic>` in a browser and subscribe. That's it -- no account needed.

## Running it

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then fill it in as above

# 1. Start the webhook server (needs RETELL_WEBHOOK_URL already pointed at it via ngrok)
uvicorn webhook_server:app --port 8000 &

# 2. One-time: create the Retell LLM + Agent, then copy the printed IDs into .env
python3 setup_retell.py
#   -> add RETELL_LLM_ID=... and RETELL_AGENT_ID=... to .env

# 3. Load the real schedule
python3 load_schedule.py schedule.json

# 4. Start the scheduler -- this is what actually places the calls
python3 scheduler.py
```

Test a single call immediately without waiting for the real time: open a Python shell and
call `retell_client.create_phone_call(...)` directly with your own number as `to_number`,
or temporarily set a medicine's `time` in the schedule to a minute from now.

## How a call plays out

1. `scheduler.py` notices one or more medicines are due at the same time (e.g. the three
   things due at 22:00), bundles them into one call, and passes Retell `medicine_list`
   (a formatted string of everything due) and `time_label` as dynamic variables -- she
   gets one natural conversation, not a call per pill.
2. Retell's agent (Claude as the brain) calls her, greets her by name, reminds her, and has
   a short natural conversation -- no keypresses, she just talks.
3. After the call, Retell analyzes the transcript and sends `webhook_server.py` a verdict:
   did she confirm taking it (`yes` / `no` / `unclear`), and whether she mentioned any
   health concern.
4. If she didn't confirm, didn't pick up, or mentioned a concern, you get a push notification
   via ntfy immediately. Everything is also logged in `mom_medicine.db` (table `call_log`).

## Things worth tightening once the basic version works

- **Retries**: right now a missed call escalates to you immediately rather than
  auto-retrying in 10 minutes. Easy to add in `scheduler.py` if you want a retry first.
- **Call volume**: the real schedule has 4 distinct call times a day (07:00, 09:00, 14:00,
  22:00) -- roughly 120 min/month, about $8-20/month on Retell depending on voice/model.
  Worth trimming to just the two problem medicines (see above) if that feels like too
  many calls for someone who's otherwise doing fine.
- **Production hosting**: swap ngrok + your laptop for a small always-on host once you're
  happy with the behavior (Railway/Render/a cheap VPS all work; the code doesn't change).
- **Guardrails**: the prompt in `setup_retell.py` explicitly tells the agent it's not a
  doctor and must never give medical advice -- re-read it before going live and adjust the
  tone/wording to how you'd actually want her spoken to.
