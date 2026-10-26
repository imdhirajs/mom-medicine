# Mom Medicine — Technical Overview

**Status as of 2026-10-16.** This document describes the system as it is actually
running in production right now. It supersedes the old root `README.md`, which
describes an earlier, local-only prototype (still present in this repo, see
["The original prototype" below](#12-the-original-prototype-root-python-scripts)).

---

## 1. What is this?

An automated voice-calling system that phones an elderly parent (currently the
project owner's mother) at her doctor-prescribed medicine times, has a real
spoken conversation in Hindi asking whether she's taken each medicine, records
her yes/no answer, retries if she doesn't pick up, and gives her son a web
dashboard to see every call, its outcome, and the full schedule — with zero
manual effort once it's set up.

It is **not** a chatbot, a reminder app, or an IVR "press 1 for yes" system —
it places a real phone call and has an actual two-way voice conversation
powered by a speech-to-text → LLM → text-to-speech pipeline (Retell AI),
delivered over a real telephone line (Twilio).

## 2. How it works — the end-to-end flow

```
┌─────────────────┐   4x/day, IST    ┌──────────────────────┐
│   Vercel Cron    │ ───────────────▶│  GET /api/cron        │
│ (vercel.json)    │  07:00 09:00     │  ?slot=HH:MM           │
└─────────────────┘  14:00 22:00     └──────────┬────────────┘
                                                 │ 1. look up which medicines
                                                 │    are due right now
                                                 │    (lib/schedule.ts)
                                                 ▼
                                      ┌──────────────────────┐
                                      │  Retell AI            │
                                      │  create-phone-call    │
                                      └──────────┬────────────┘
                                                 │ 2. Retell dials out over
                                                 │    Twilio SIP trunk
                                                 ▼
                                      ┌──────────────────────┐
                                      │  Twilio Elastic SIP   │
                                      │  Trunk (outbound)     │
                                      └──────────┬────────────┘
                                                 │ 3. real phone call,
                                                 │    Hindi conversation
                                                 ▼
                                         📞  Mom's phone
                                                 │
                                                 │ 4. Retell's own STT→LLM→TTS
                                                 │    pipeline runs the call,
                                                 │    then analyzes the transcript
                                                 ▼
                       ┌─────────────────────────────────────────┐
                       │  POST /api/webhook?secret=...            │
                       │  events: call_ended, call_analyzed       │
                       └───────────────┬───────────────────────┬─┘
                                        │                       │
                                        ▼                       ▼
                         ┌───────────────────────┐   ┌───────────────────────┐
                         │  Vercel Blob storage    │   │  Google Sheets         │
                         │  (event-sourced JSON)   │   │  (human-readable log)  │
                         └───────────┬─────────────┘   └───────────────────────┘
                                     │ read at request time
                                     ▼
                         ┌───────────────────────┐        no answer, retries
                         │  Next.js Dashboard      │        exhausted
                         │  (4 pages, read-only)   │◀───────────────┐
                         └───────────────────────┘                 │
                                     ▲                              │
                                     │ read every 5 min    ┌─────────────────┐
                                     └──────────────────────│ GET /api/retry   │
                                                            │ (Vercel Cron,    │
                                                            │  every 5 min)    │──▶ ntfy.sh push
                                                            └─────────────────┘    to the owner
```

Step by step:

1. **Vercel Cron** fires 4 times a day (one cron entry per medicine time slot,
   see [§6](#6-the-cron-schedule)) and hits `GET /api/cron?slot=07:00` (etc.)
   on the deployed Next.js app.
2. That route (`app/api/cron/route.ts`) checks `lib/schedule.ts` — a hardcoded
   model of the actual prescription — to work out exactly which medicines are
   due *today, at this slot* (handling daily / specific-weekday / alternate-day
   / once-a-month recurrence). If nothing is due (e.g. an alternate-day
   medicine on its "off" day), it does nothing and returns.
3. If something is due, it calls **Retell AI's `create-phone-call` API**,
   passing the medicine list and a time-of-day label as *dynamic variables*
   that get substituted into the conversation prompt.
4. Retell dials the number through a **Twilio Elastic SIP Trunk** that's been
   connected to Retell as a custom telephony integration (this project does
   *not* use a Retell-purchased number — it uses a Twilio number the project
   owner already controls, connected via SIP).
5. Retell's own agent (configured once, see [§5](#5-the-retell-agent-configuration))
   runs the actual conversation: speech-to-text on her replies, an LLM deciding
   what to say next (following a fixed Hindi conversation script), and
   text-to-speech for the agent's voice. No code in this repo is "in the loop"
   during the call itself — Retell runs it end to end.
6. When the call ends, Retell **analyzes the transcript** with a small model
   and extracts two structured fields: `medicine_taken_confirmation`
   (`yes` / `no` / `unclear`) and `health_concern_flag` (free text or `none`).
7. Retell **POSTs two webhook events** back to this app —
   `call_ended` (raw call metadata: duration, disconnection reason, recording
   URL) and `call_analyzed` (the structured yes/no/unclear + health flag) —
   to `app/api/webhook/route.ts`.
8. That route writes **both events** to two places in parallel:
   - **Vercel Blob storage**, as the system of record (see
     [§7](#7-data-storage-the-event-sourcing-pattern)).
   - **Google Sheets**, as a simple human-readable append-only log the owner
     can open directly without the dashboard.
9. A **second cron job hits `GET /api/retry` every 5 minutes**. If the latest
   attempt for a given slot ended with no engagement at all (no answer, busy,
   voicemail, etc.), it places another call; after the retry policy is
   exhausted, it sends the owner a push notification instead. See
   [§8](#8-retrying-missed-calls-and-notifying-the-owner).
10. The **dashboard** (`/`, `/history`, `/schedule`, `/settings`) is a set of
    Next.js Server Components that read every event out of Blob storage on
    every request (`force-dynamic`, no caching) and render stats, a 14-day
    chart, a confirmation-rate donut, a recent-calls table, and a live
    "today's schedule" status board.

## 3. Tech stack

| Layer | Technology | Why |
|---|---|---|
| Voice AI / conversation engine | **Retell AI** (`api.retellai.com`) | Handles the actual phone call: speech-to-text, the conversational LLM, text-to-speech, call analysis, and webhooks — one API instead of stitching together Twilio + Whisper + an LLM + a TTS vendor by hand. |
| Telephony / PSTN | **Twilio Elastic SIP Trunking** | The project owner already had a Twilio number that can call Indian numbers; rather than buying a new Retell-hosted number, the existing Twilio number is connected to Retell via a SIP trunk ("Connect to your number via SIP trunking" in Retell's dashboard). |
| Web app / dashboard | **Next.js 15 (App Router)**, React 19, TypeScript | Server Components fetch data straight from Blob storage with no separate backend API layer to maintain; API routes (`app/api/*/route.ts`) double as the webhook receiver and the cron targets in the same codebase. |
| Styling | **Tailwind CSS 3** | Utility-first, fast to iterate, no separate CSS files to keep in sync across components. |
| Hosting / deployment | **Vercel, Pro plan ($20/mo)** | One `vercel deploy --prod` ships the whole app; Vercel Cron and Vercel Blob are first-party, zero-extra-infra features of the same platform. Pro specifically unlocks **exact, per-minute cron scheduling and more than one run per day** — the Hobby plan caps cron at once/day with only "within the hour" accuracy, which isn't enough for the retry system in §8. |
| Scheduling | **Vercel Cron Jobs** (`vercel.json`) | Four cron entries for the scheduled calls, plus a fifth that runs every 5 minutes to check for and place retries ([§6](#6-the-cron-schedule)). No separate always-on scheduler process to keep alive. |
| Data storage (system of record) | **Vercel Blob** (`@vercel/blob`) | Simple key/blob storage, no database to provision. Used with an **event-sourcing** write pattern (see [§7](#7-data-storage-the-event-sourcing-pattern)) specifically to avoid a race condition that corrupted data early on. |
| Secondary data sink | **Google Sheets API v4** via a **Google Cloud service account** (`google-auth-library`, JWT auth) | A human-friendly, zero-dashboard-needed copy of every event, written live, the same instant the Blob write happens. |
| Missed-call alerting | **ntfy.sh** (plain HTTP POST, no account/API key) | A free push-notification service: the app POSTs a message to a private topic URL and the owner's phone (with the ntfy app subscribed to that topic) gets an alert. Chosen over email/SMS because it needs zero new paid account or provider setup. |
| Original prototype (superseded) | **Python 3**, FastAPI, SQLite, APScheduler | The very first version of this system, built before moving to Vercel. Still present in the repo root; see [§12](#12-the-original-prototype-root-python-scripts). Not part of the production path anymore. |

## 4. Repository structure

```
Mom Medicine/
├── TECH_OVERVIEW.md          ← this file
├── README.md                 ← OLD, describes the superseded Python prototype's setup
├── schedule.json              ← the Python prototype's copy of the prescription schedule
│
├── retell_client.py           ┐
├── setup_retell.py            │  Python prototype (see §12) — NOT the production
├── scheduler.py                │  system anymore, kept for local debugging /
├── webhook_server.py           │  manual test-call triggering
├── schedule_store.py           │
├── load_schedule.py           ┘
│
└── dashboard/                 ← THE PRODUCTION APP (deployed to Vercel)
    ├── vercel.json             ← cron job definitions (4 call slots + 1 retry checker)
    ├── package.json
    ├── tailwind.config.ts
    │
    ├── lib/
    │   ├── schedule.ts         ← single source of truth for the prescription
    │   │                          schedule + recurrence logic (daily/weekly/
    │   │                          alternate/monthly), IST time helpers,
    │   │                          retry policy constants
    │   ├── retell.ts           ← thin wrapper around Retell's create-phone-call API
    │   ├── store.ts            ← Blob storage read/write (event-sourced),
    │   │                          retry/notify-marker helpers
    │   ├── sheets.ts            ← Google Sheets append-row client (JWT auth)
    │   └── notify.ts            ← ntfy.sh push notification client
    │
    ├── app/
    │   ├── layout.tsx           ← root layout, page metadata, viewport
    │   ├── page.tsx              ← Dashboard (/) — stats, charts, recent calls, today's status
    │   ├── history/page.tsx     ← full call history table (/history)
    │   ├── schedule/page.tsx    ← the prescription schedule, read-only (/schedule)
    │   ├── settings/page.tsx    ← masked config display (/settings)
    │   │
    │   └── api/
    │       ├── cron/route.ts    ← GET, hit by Vercel Cron, triggers the scheduled call
    │       ├── retry/route.ts   ← GET, hit by Vercel Cron every 5 min, retries/notifies
    │       ├── webhook/route.ts ← POST, hit by Retell, records call outcomes
    │       └── export/route.ts  ← GET, read-only JSON dump (used for debugging/Sheets backfill)
    │
    └── components/
        ├── Sidebar.tsx          ← nav (desktop fixed sidebar + mobile hamburger drawer)
        ├── StatCard.tsx
        ├── Donut.tsx            ← confirmation-rate donut chart (pure CSS conic-gradient)
        ├── CallsOverTime.tsx    ← 14-day bar chart
        ├── CallsTable.tsx       ← calls table (used on both Dashboard and History)
        └── TodaySchedule.tsx    ← today's live per-slot status
```

## 5. The Retell agent configuration

Retell AI has two resources behind the phone number: an **LLM resource**
(the prompt, the conversation logic, the tools it can call) and an **Agent
resource** (voice, language, STT settings, webhook URL, post-call analysis
schema). Both are configured once via the Retell dashboard / API, not on
every call — `create-phone-call` just tells Retell *which* already-configured
agent to use and passes per-call variables.

Current configuration (set up through iterative live-call debugging — see
`README.md`'s change history and the Python prototype's `setup_retell.py` for
the exact prompt text, which is mirrored in the live Retell LLM resource):

| Setting | Value | Why |
|---|---|---|
| Language | `hi-IN` (Hindi) | The mother only speaks Hindi. |
| STT mode | `accurate` (not the default `fast`) | The `fast` mode had a very high Hindi word-error-rate in testing (the agent couldn't understand her replies at all); `accurate` fixed it. |
| Voice | `inworld-Saanvi` | Picked after the user rejected the first voice (`11labs-Monika`) as unnatural; this one tested as warmer. |
| Telephony transport | **UDP**, not TCP | The very first live call had a connected SIP session but completely silent audio in both directions. Root-caused (via per-channel RMS analysis of the call recording) to the SIP trunk's Outbound Transport being set to TCP; switching to UDP fixed it. |
| Tools | `end_call` (a Retell built-in tool) | The LLM is instructed to call this immediately after getting a clear yes/no, so the call ends cleanly instead of lingering or timing out. |
| Post-call analysis | 2 custom fields: `medicine_taken_confirmation` (`yes`/`no`/`unclear`), `health_concern_flag` (free text or `none`) | Retell runs a small model over the transcript after the call and returns these as structured data in the `call_analyzed` webhook — this is what the dashboard's "confirmed" status is built from. |
| Webhook events | `call_ended`, `call_analyzed` | Both are POSTed to `/api/webhook`. |
| Conversation script (summarized) | Greet by name → state the medicine(s) due → ask a direct yes/no → if yes, thank her and hang up → if no, tell her to take it now and hang up → if she mentions feeling unwell, say her son will be told, then hang up. Never give medical advice, never suggest a double dose. | Written to match exactly how the project owner described wanting the call to go, in Hindi, kept under a minute. |

## 6. The cron schedule

`dashboard/vercel.json`:
```json
{
  "crons": [
    { "path": "/api/cron?slot=07:00", "schedule": "30 1 * * *" },
    { "path": "/api/cron?slot=09:00", "schedule": "30 3 * * *" },
    { "path": "/api/cron?slot=14:00", "schedule": "30 8 * * *" },
    { "path": "/api/cron?slot=22:00", "schedule": "30 16 * * *" },
    { "path": "/api/retry", "schedule": "*/5 * * * *" }
  ]
}
```
Vercel Cron schedules are **UTC**, and the medicine schedule is in **IST
(UTC+5:30)**. Each call-slot entry's UTC time is the IST time minus 5:30
(e.g. 07:00 IST → 01:30 UTC). There are 4 separate call-slot entries (not one
job that loops) so that `/api/cron` can be told which slot it *intends* to be
(`?slot=07:00`), which the route trusts over wall-clock time.

**This project runs on Vercel Pro**, which gives exact, per-minute cron
precision and allows any cron frequency (the Hobby plan caps cron at once a
day with only "within the hour" accuracy, and can't run a job every 5
minutes at all). That's what makes the 5th entry — `/api/retry` running every
5 minutes — possible; see [§8](#8-retrying-missed-calls-and-notifying-the-owner).

## 7. Data storage: the event-sourcing pattern

**This specific design exists to fix a real bug.** The first version of
`lib/store.ts` stored all calls in one shared `calls.json` Blob file and did a
read-modify-write on every webhook. Retell sends `call_ended` and
`call_analyzed` for the same call only milliseconds apart; two near-simultaneous
read-modify-writes raced, and one overwrote the other — a real call's
confirmed status came back wrong on the dashboard.

The fix: **every event writes its own, immutable file.** Nothing is ever
read-modified-written.

```
data/events/{call_id}/triggered.json   ← written by /api/cron or /api/retry
data/events/{call_id}/ended.json        ← written by /api/webhook (call_ended)
data/events/{call_id}/analyzed.json     ← written by /api/webhook (call_analyzed)

data/retries/{reminder_id}/notified.json  ← written by /api/retry, marks that
                                              the "she never answered" alert
                                              has already been sent once
```

`getAllCalls()` (in `lib/store.ts`) lists every blob under `data/events/`,
fetches and merges all events belonging to the same `call_id` **at read
time**, and derives a final `status` (`triggered` / `ended` / `analyzed` /
`escalated`) from whichever fields are present. Because writes never touch
each other's files, there is no race condition to have, by construction.

Every call record also carries `reminder_id` (`"{date}_{slot}"`, e.g.
`"2026-10-16_07:00"`) and `attempt` (1 = the original scheduled call, 2+ =
retries) — this is what lets `/api/retry` group an original call with its
retries and know how many tries have already happened. Calls written before
this feature existed don't have these fields; `getAllCalls()` defaults them
to `attempt: 1, reminder_id: ""` so old data still displays correctly and is
simply ignored by the retry logic (nothing to group it by).

## 8. Retrying missed calls, and notifying the owner

If the call rings out, goes to voicemail, or she otherwise never engages at
all (Retell's `disconnection_reason` is one of `dial_no_answer`, `dial_busy`,
`dial_failed`, `voicemail_reached`, or `inactivity`), the system retries
automatically instead of just logging it as missed.

**Policy** (`lib/schedule.ts`): `RETRY_MAX_ATTEMPTS = 3` (the original call
plus 2 retries), `RETRY_INTERVAL_MINUTES = 15`. Both constants are imported by
`/api/retry` *and* the dashboard UI, so the numbers shown to the owner always
match what the system actually does.

`app/api/retry/route.ts` runs every 5 minutes (see [§6](#6-the-cron-schedule))
and, for every `reminder_id` group:

1. Finds the **latest** attempt in that group.
2. **Skips it** if she already gave a real answer (`confirmed === "yes"` or
   `"no"`) — that's a resolved call, not a missed one — or if the call hasn't
   ended yet, or if it ended for a reason that isn't "never answered".
3. **Skips it** if fewer than 15 minutes have passed since that attempt, or
   if more than 6 hours have passed (a staleness guard, so a long outage
   doesn't suddenly fire off a batch of very late retry calls once it's
   fixed).
4. If the latest attempt number is **below** `RETRY_MAX_ATTEMPTS`: places
   another call via the same `createPhoneCall()` used by `/api/cron`, reusing
   the exact same `medicine_text` that was read to her the first time, and
   records it as the next attempt in the same `reminder_id` group.
5. If the latest attempt number has **reached** `RETRY_MAX_ATTEMPTS`: sends
   one push notification to the owner via `lib/notify.ts` → ntfy.sh (unless
   one was already sent for this `reminder_id`, checked via the
   `data/retries/{reminder_id}/notified.json` marker), and stops — it does
   not retry forever.

The dashboard reflects this live: `TodaySchedule.tsx` shows
`"No answer -- retrying (2/3)"` while a retry is still pending, and
`"No answer -- you've been notified"` once retries are exhausted;
`CallsTable.tsx` tags any row with `attempt > 1` as `retry 1`, `retry 2`, etc.
so the retry chain for a given reminder is visible as separate rows.

**Setup required**: install the [ntfy app](https://ntfy.sh/) (iOS/Android) or
just open `https://ntfy.sh/<your-topic>` in a browser, subscribe to a topic
name of your choosing, and set that same name as the `NTFY_TOPIC` environment
variable (see [§10](#10-environment-variables)). Until `NTFY_TOPIC` is set,
`lib/notify.ts` silently no-ops — retries still happen, but no alert is sent.

## 9. The dashboard

Four pages, all Next.js Server Components (`export const dynamic =
"force-dynamic"` — no caching, every page load reads live Blob data):

- **`/` (Dashboard)** — 4 stat cards (total calls, confirmed, missed,
  confirmation rate), a 14-day calls bar chart, a confirmation-rate donut, a
  recent-calls table, and a live "today's schedule" panel showing each of
  today's slots as Upcoming / Call in progress / Taken / Not taken / No
  answer -- retrying / No answer -- you've been notified / No clear answer /
  Call not placed yet.
- **`/history`** — the full calls table, unpaginated beyond the table's own
  25-row cap, with each retry shown as its own tagged row.
- **`/schedule`** — a read-only view of the exact prescription schedule
  (`lib/schedule.ts`), grouped by call time, with recurrence shown per
  medicine, plus the retry policy.
- **`/settings`** — masked phone numbers, current voice/language config, the
  retry policy, whether missed-call alerting is configured, and an explicit
  warning that the dashboard has **no authentication** — anyone with the URL
  can view it.

**Mobile**: below the 768px breakpoint, `Sidebar.tsx` switches from a fixed
desktop sidebar to a top bar with a hamburger button that opens a slide-in
drawer with the same 4 nav links; charts and tables use horizontal
scroll/stacking instead of squeezing to stay readable on a phone.

## 10. Environment variables

All of these are set as **Vercel Project → Environment Variables** (not
committed to the repo). Scope ("Environments" column) matters: the Google
Sheets vars are **Production-only** on purpose, so `vercel env pull` for local
development won't fetch them and `lib/sheets.ts` simply no-ops locally.

| Variable | Used by | Purpose |
|---|---|---|
| `RETELL_API_KEY` | `lib/retell.ts` | Bearer token for every Retell API call. |
| `RETELL_AGENT_ID` | `app/api/cron/route.ts`, `app/api/retry/route.ts` | Which pre-configured Retell agent to use for the call. |
| `RETELL_FROM_NUMBER` | `app/api/cron/route.ts`, `app/api/retry/route.ts` | The Twilio number (E.164) the call is placed from. |
| `MOM_PHONE_NUMBER` | `app/api/cron/route.ts`, `app/api/retry/route.ts` | The number being called (E.164). |
| `CRON_SECRET` | `app/api/cron/route.ts`, `app/api/retry/route.ts`, `app/api/export/route.ts` | Vercel Cron sends this as `Authorization: Bearer <value>` automatically; also used to protect the manual `/api/export` dump. |
| `WEBHOOK_SECRET` | `app/api/webhook/route.ts` | Must match the `?secret=` query param Retell is configured to send on its webhook URL. |
| `BLOB_READ_WRITE_TOKEN` | `lib/store.ts` (via `@vercel/blob`) | Auth for reading/writing the Blob store. Marked "Sensitive" in Vercel, so it's write-only after creation — can't be read back locally, hence the `/api/export` workaround for inspecting stored data. |
| `BLOB_STORE_ID`, `BLOB_WEBHOOK_PUBLIC_KEY` | Vercel Blob plumbing | Auto-set when the Blob store is linked to the project; not read directly by app code. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `lib/sheets.ts` | Identifies the GCP service account used for Sheets auth. |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | `lib/sheets.ts` | The service account's private key (JWT signing). Stored with literal `\n` escapes, unescaped at runtime. |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | `lib/sheets.ts` | Which Google Sheet to append rows to. If unset, Sheets sync silently no-ops (used for local dev). |
| `NTFY_TOPIC` | `lib/notify.ts` | The ntfy.sh topic name to POST missed-call alerts to. If unset, notifications silently no-op — retries still run. |

## 11. How to run and deploy it

### Local development (dashboard)
```bash
cd dashboard
npm install
vercel link                 # one-time: connect this folder to the Vercel project
vercel env pull .env.local  # pulls Development/Preview-scoped env vars
npm run dev                 # http://localhost:3000
```
Note: `BLOB_READ_WRITE_TOKEN` is "Sensitive" and won't come down via `env
pull` — the Dashboard/History pages will error locally without it (they call
Blob's `list()`). The Schedule and Settings pages don't need it and work fine
locally. The Google Sheets vars are Production-only by design and will no-op
locally — that's expected, not a bug.

### Deploying
```bash
cd dashboard
vercel deploy --prod --yes
```
This builds (`next build`, with full TypeScript + ESLint checks) and promotes
straight to the production alias (`mom-medicine-dashboard.vercel.app`). Cron
jobs and the live webhook keep running against whatever was last deployed —
there's no separate "staging" environment in this setup, so changes go live
immediately on deploy.

### Testing a call without waiting for the schedule
Hit the cron endpoint manually with the right secret and a slot that has
medicines due:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://mom-medicine-dashboard.vercel.app/api/cron?slot=07:00"
```
Or test the retry checker directly:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://mom-medicine-dashboard.vercel.app/api/retry"
```

## 12. The original prototype (root Python scripts)

Before moving to Vercel, this project started as a local-only Python system:
`scheduler.py` (APScheduler, checks every minute, runs forever on a laptop),
`webhook_server.py` (FastAPI, needs `ngrok` to get a public URL for Retell's
webhook), `schedule_store.py` (SQLite), and `notify_fallback.py` (push
notifications via `ntfy.sh` — the same service `lib/notify.ts` now uses in
production). `retell_client.py` and `setup_retell.py` are still occasionally
useful for manually creating/updating the Retell LLM+Agent or triggering
one-off test calls from a Python shell, but **none of these scripts run in
production** — the Vercel app in `dashboard/` replaced the scheduler, the
webhook server, and the SQLite store entirely. The root `README.md` documents
this older setup in detail and is now historical.

## 13. Known limitations / things worth hardening

- **No authentication on the dashboard.** Anyone with the URL can view call
  logs, transcripts, and summaries. Flagged on `/settings`; not yet built.
- **Single hardcoded recipient.** The schedule, phone number, and prompt all
  assume one person (the project owner's mother); multi-recipient support
  would need `lib/schedule.ts` and the cron/retry routes to be parameterized
  per person.
- **Prescription schedule is hardcoded in code** (`lib/schedule.ts`), not
  editable from the dashboard — changing it means editing the file and
  redeploying.
- **Retry policy is fixed in code** (3 attempts, 15 minutes apart) — not
  adjustable from the dashboard; a config page would need to read/write these
  as data instead of constants.

## 14. How to build this from scratch

If you wanted to build an equivalent system from zero, in order:

1. **Get a Twilio account and number** that can place outbound calls to your
   target country. Note the SIP trunking credentials.
2. **Get a Retell AI account**, verify identity (required before any outbound
   calling), and connect your Twilio number via **Build → "Connect to your
   number via SIP trunking"** rather than buying a Retell-hosted number — set
   **Outbound Transport to UDP** (see §5 for why).
3. **Create a Retell LLM resource** (`POST /create-retell-llm`) with your
   conversation prompt, a `begin_message`, and any tools (e.g. `end_call`).
   Write the prompt as a strict step-by-step script if you want predictable
   behavior rather than an open-ended chatbot.
4. **Create a Retell Agent resource** (`POST /create-agent`) pointing at that
   LLM, with: `voice_id` (pick from Retell's voice library), `language`,
   `stt_mode: "accurate"` if the language isn't English, `webhook_url` (you'll
   point this at your own app once deployed), `webhook_events: ["call_ended",
   "call_analyzed"]`, and `post_call_analysis_data` describing the structured
   fields you want extracted from each call's transcript.
5. **Scaffold a Next.js app** (`npx create-next-app`) with the App Router and
   TypeScript. Add `@vercel/blob` for storage.
6. **Write the schedule model** — whatever recurrence rules your use case
   needs (daily / specific weekdays / alternate-day / monthly, as here), plus
   a pure function that answers "what's due at time X on date Y".
7. **Write the cron route** — reads the schedule for its slot, calls Retell's
   `create-phone-call`, records a `triggered` event tagged with a
   `reminder_id` (e.g. `{date}_{slot}`) and `attempt: 1`.
8. **Write the webhook route** — verifies a shared secret, handles
   `call_ended` and `call_analyzed`, records events. **Use one immutable file
   per event, never a shared read-modify-write file**, to avoid the race
   condition described in §7.
9. **Write a retry route** on its own cron schedule (needs a plan that allows
   more than once-daily cron, e.g. Vercel Pro) — group calls by
   `reminder_id`, and for any whose latest attempt truly went unanswered
   (not just "she said no"), either place another call (incrementing
   `attempt`) or, past your max-attempts limit, send a notification exactly
   once (guard this with a persisted "already notified" marker).
10. **Set up Vercel**: link the project, create a Blob store and attach it,
    add `vercel.json` with one cron entry per call time plus the retry
    checker (converting your local call times to UTC), set all required env
    vars, and deploy.
11. **Build the dashboard pages** as Server Components that read the Blob
    store fresh on every request — no client-side state management needed for
    a read-only dashboard like this.
12. **(Optional) Add Google Sheets live sync**: create a GCP project, enable
    the Sheets API, create a service account, share your target Sheet with
    the service account's email as an Editor, and use `google-auth-library`'s
    JWT client to call `spreadsheets.values.append` from your webhook route.
13. **(Optional) Add missed-call alerting**: pick a zero-setup channel like
    ntfy.sh (POST to a private topic URL, no account needed) so you don't
    have to check the dashboard proactively.
14. **Test with your own phone number first** before pointing the system at
    the real recipient, and watch the dashboard for a few days before
    trusting it unattended.
