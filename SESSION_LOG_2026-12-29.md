# Mom Medicine: what happened on Tuesday 29 Dec 2026

Read this first next time. This repository is public, so this file holds no phone numbers, keys,
dashboard address or call records.

## Where things stand

- The app moved from Vercel (deployment paused) to **Cloudflare Workers + D1**. The address is in your
  Cloudflare account under Workers, `mom-medicine-dashboard`.
- Reminder calls are **on**: 7:00 am, 9:00 am, 2:00 pm, 10:00 pm IST. First timer-placed call: 30 Dec.
- **The app code from this day is deployed but not committed to GitHub.** It lives on the Mac.
- Do not unpause the old Vercel project: she would be called twice.

## What was done

1. **Hosting:** Cloudflare Worker with a 5-minute cron (`worker.ts`), D1 database, `scripts/go-live.py`
   to upload keys and point the Retell webhook at the new address. Deploy with `npm run deploy` in
   `dashboard/`. Google Sheets copy is off (its keys are not set).
2. **Redesign:** new minimal look for all pages, light and dark, desktop and phone. Removed invented
   data from the old dashboard. Chart marker and controls now move smoothly.
3. **Costs page:** cost per day, month split (voice, AI, phone line, website). Voice and AI are Retell's
   figures; the phone line is an estimate from Twilio's published price (`lib/pricing.ts`).
4. **Call script:** the call now ends with "क्या आपने दवाई ले ली?" and asks once more if the answer is
   unclear. Updated in Retell and in `setup_retell.py`.
5. **Fixes:** never-answered calls are retried; unclear answers are no longer shown as "Taken"; a test
   call no longer crashes the dashboard; only calls to her appear in the call list.

## Useful to know

- Retell's `telephony_provider_permission_denied` here means "rang out unanswered" (SIP 403 after the
  full ring time). It is not a login problem.
- Tested with two real calls to the owner's phone. A spoken "no" was recorded correctly.

## Still open

- Not yet seen on a real call: timer-placed call, retry, phone alert, a "yes" recorded as Taken.
- The Cloudflare free plan's processing limit is exceeded by page loads. The $5/month plan is advised.
  If you upgrade, set `HOSTING_CENTS_PER_MONTH = 500` in `lib/pricing.ts`.
- The dashboard has no password.
- A health concern mentioned on a call shows on the dashboard but sends no alert.
- The app does not stop by itself when the prescription course ends (follow-up 14 Apr 2027).
