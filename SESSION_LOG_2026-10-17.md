# Mom Medicine: what happened on Saturday 17 Oct 2026

Read this first the next time you open the project. It explains where things stand, what changed today,
and what is still open. No passwords or API keys are in this file.

---

## 1. The state of things right now

- **The system is live and calling your mother.** The target number is now your mother's (ends in **77**).
  Your own number (ends in 6307) was used for testing and is no longer called.
- **Next scheduled call: tonight, 10:00 pm IST.** It is the first fully automatic call to her. Calls go out
  daily at **7:00 am, 9:00 am, 2:00 pm and 10:00 pm IST**.
- **Dashboard:** https://mom-medicine-dashboard.vercel.app (redesigned today, deployed, working).
- **Nothing is running on your Mac for this project** except old leftovers from the first prototype
  (see section 8). The real system runs on Vercel and Retell, so your Mac can be off.

**First thing to do next time:** open the dashboard, go to *Call history*, and look at what happened to
tonight's 10:00 pm call. Click the call card to read the report.

---

## 2. How the whole thing works (short version)

1. **Vercel** runs a timer (cron) at each call time. It tells **Retell AI** to phone your mother.
2. **Retell** places the call from a US number. An AI voice speaks Hindi (voice: inworld-Saanvi,
   model: Claude via Retell) and follows the script in `setup_retell.py`.
3. When the call ends, Retell sends the result to the dashboard (`/api/webhook`). The dashboard stores it
   in **Vercel Blob** and also adds a row to a Google Sheet.
4. If she doesn't pick up, the system **retries twice, 15 minutes apart**. After the third try with no
   answer, you get a **push notification** (ntfy.sh, topic set in `NTFY_TOPIC`).

Where things live:

| What | Where |
|---|---|
| Dashboard code | `dashboard/` (Next.js, deployed to Vercel project `mom-medicine-dashboard`) |
| Medicine list and times | `dashboard/lib/schedule.ts` (mirrors `schedule.json`) |
| What the AI says on the call | `setup_retell.py` (this is the source of truth) |
| Retell API helper | `retell_client.py` |
| Secrets (do not share) | `.env` (project root), `dashboard/.env.local`, `dashboard/.env.kie.local` |

---

## 3. What the call sounds like now

**Opening line (spoken once):**
> नमस्ते Subha जी, मैंने आपको [सुबह / दोपहर / शाम / रात] की दवाई याद दिलाने के लिए call किया था।
> कृपया दवाई समय पर ले लीजिए। कोई सवाल हो तो बता दीजिए।

**Rules the AI follows:**
- Give the reminder, listen, reply with **one short sentence**, then hang up. No follow-up questions.
- If she says she took it: "ठीक है, बहुत अच्छा।" If she hasn't: "कृपया समय पर दवाई ले लीजिए।"
- If she asks a question, it answers briefly from the prescription (which medicine, how many tablets,
  before or after food). If it doesn't know, it says it will tell her son.
- If she mentions feeling unwell, it doesn't advise. It says it will tell you.
- If she says nothing, the call ends by itself after 10 seconds of silence.
- **It must never promise to call her back.** If she asks, it says it will call at the *next medicine time*.
- If she talks over the opening line (for example "hello, hello"), it repeats the reminder once before
  hanging up.
- **Voicemail:** it leaves the same short reminder in Hindi (it used to leave an English message).

**Limits set in Retell (these protect your credits):**

| Setting | Value | Why |
|---|---|---|
| Ring time | 60 s | Unanswered calls cost nothing, and 30 s was too short for her |
| Max call length | 60 s | Hard cap, the minimum Retell allows |
| Hang up after silence | 10 s | Also the minimum Retell allows |
| Wait before speaking | 2 s | Lets her "hello" finish first |
| Interruption sensitivity | 0.2 | So a stray "hello" doesn't cut the reminder off |

To change anything above: edit `setup_retell.py`, then from the project root run
`.venv/bin/python setup_retell.py`. It updates the live agent in place. The phone number keeps working.

---

## 4. Today's story, in order

**Redesign (dashboard)**
1. Rebuilt the dashboard in the style of your reference image (dark, lime accent, pill shapes, notched cards).
2. Made it premium: **glass panels, gradient colours (lime to teal), light and dark mode** with a toggle
   (sun/moon button, remembers your choice), and duotone icons.
3. Generated 3D artwork with **Kie AI** (a glass capsule and three glass orbs for morning, afternoon and
   night). Files are in `dashboard/public/img/`. The generator is `dashboard/scripts/generate-images.mjs`.
4. Made every call **easy to read**. Each call now has a report: *when we called, did she pick up, what she
   answered, did it go as planned, which medicines (with dose), and what you should do next.*
5. Checked mobile at 320, 360, 390, 430 and 768 px: **no sideways scrolling** on any page.
6. Deployed to production.

**Call script and number**
7. Test calls to **your** number to fix the script. The first version chatted too much and never hung up
   (the AI never used its hang-up tool, and the limits were 30 s silence and 5 min total).
8. Rewrote it as "remind, reply once, hang up", added the hard limits above, and stopped retrying calls
   where she picked up but stayed silent (no point re-calling a reminder she already heard).
9. **Switched the target number to your mother's** (Vercel production, `.env`, `dashboard/.env.local`).

**Calls to your mother (times are IST)**

| Time | Result |
|---|---|
| 2:19 pm | Rang 30 s, no answer. Cost nothing. |
| 2:39 pm | Rang 30 s, no answer. Cost nothing. |
| 2:44 pm | Ring time now 60 s. She answered and said "hello", which **interrupted the AI**. The reminder was never delivered. Real bug found. |
| 2:46 pm | After the fix: **she heard the full reminder** and said "हाँ, ठीक है". She also asked "if I forget, please call again". The AI answered "of course", which it **cannot** do. Fixed straight after. |

None of these four manual calls were recorded as official reminders (see section 7).

---

## 5. The dashboard

- **Pages:** Dashboard (today at a glance), Call history, Schedule, Settings.
- **Click any call card** to open its report. You can link straight to one: `/history?call=<call id>`.
- **Light/dark toggle** is at the bottom of the left bar (and in the bottom bar on phones).
- **Colour meaning:** lime-teal = taken or next up, coral = needs attention, amber = warning.

**Run it on your Mac (optional):**
```
cd dashboard
npx next dev -p 3100
```
Open http://localhost:3100. Port 3000 is used by another project of yours. Locally it shows **made-up
sample data** (an amber "Sample data" tag appears) because the Blob token isn't available on your Mac.
Live data only shows on the deployed site.

**Deploy:** `cd dashboard && vercel deploy --prod --yes`. It goes live immediately.

---

## 6. Your mother's number and what to expect

- She answered on the **60-second ring**, so the longer ring seems to help.
- The caller ID is a **US number (ending 91)**. Many people in India don't answer unknown international
  numbers. If she misses calls, ask her to save the number and answer it.
- A call that rings out shows in the dashboard as "She didn't pick up". That is normal.

---

## 7. Known problems and things not done yet

1. **No login on the dashboard.** Anyone with the link can read her call summaries. The Settings page
   warns about this. **Worth fixing soon**, since it now shows your mother's real calls.
2. **Manual calls aren't tracked properly.** The calls I placed by hand today appear in history as
   "Reminder call" with no medicine list. They don't count toward a time slot (so the 2:00 pm card can't turn
   "taken" from them), and they are **never retried or escalated**. Scheduled calls are tracked fully.
3. **The "no callback promise" wording is untested** on a real call (it's in the live script, but nobody has
   heard it yet).
4. **The dashboard history is mostly test data.** Today's earlier calls went to your number. Real tracking
   starts with tonight's call.
5. **The 2:00 pm slot today** was recorded as "not taken" from a test call to your phone. Ignore it.
6. **Not a git repository.** There is no version history or backup of this code. Consider creating a
   private GitHub repo. Make sure `.env`, `dashboard/.env.kie.local` and `mom_medicine.db` are ignored first.
7. **Silent pickups are not escalated.** If she picks up, hears the reminder and says nothing, you won't
   get a push notification. It shows on the dashboard as "answer wasn't clear". This was a deliberate trade-off to
   save credits.
8. **Timezone detail:** the code that decides which medicine is due uses the server's clock. It is correct
   on Vercel. If you ever run it on a Mac outside India, it could be off by a day near midnight.

---

## 8. Leftovers you can ignore (or clean up)

- `webhook_server.py`, `scheduler.py`, `mom_medicine.db` and the root `README.md` describe the **first
  prototype** that ran on your laptop. Production doesn't use them. Only `setup_retell.py` and
  `retell_client.py` are still in use.
- A `uvicorn` process (port 8000) and a `cloudflared` tunnel from the prototype were still running earlier
  today. The tunnel was already dead ("Tunnel not found"). They can be stopped safely.
- Helper scripts I used to place and watch calls were in a temporary folder and are gone. To place a
  one-off call yourself, from the project root:

```python
# run with: .venv/bin/python this_file.py
import os
from dotenv import load_dotenv
load_dotenv(".env")
import retell_client as rc
call = rc.create_phone_call(
    from_number=os.environ["RETELL_FROM_NUMBER"],
    to_number=os.environ["MOM_PHONE_NUMBER"],
    agent_id=os.environ["RETELL_AGENT_ID"],
    dynamic_variables={"medicine_list": "Mitiheme (iron) -- 3 tablets (after lunch)", "time_label": "दोपहर"},
)
print(call["call_id"])
```
Then read the result with `rc.get_call(call_id)` (it has the transcript and the reason the call ended).

---

## 9. Useful facts

- **Retell agent:** `agent_fa0ab9f822dcbf0e665e59c010`, **LLM:** `llm_af91ef7881f377ffddac4b8b353e`.
- **Vercel project:** `mom-medicine-dashboard` (team `dhiraj-ss-projects`).
- **Prescription:** Dr. Aastha Gupta, 14 Oct 2026. Any change means editing both
  `dashboard/lib/schedule.ts` and `schedule.json`, then redeploying.
- **Costs:** unanswered calls are free. Answered calls are billed per second, and each is capped at 60 s.
- **Images:** to make more, run `node scripts/generate-images.mjs` inside `dashboard/`. The Kie AI key is in
  `dashboard/.env.kie.local`.
- **If the AI says something wrong:** change the prompt in `setup_retell.py`, run
  `.venv/bin/python setup_retell.py`, and the next call uses it.
