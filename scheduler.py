"""Checks the medicine schedule and triggers a Retell call at each due time.

Run this as a long-lived process:  python scheduler.py
It wakes up every minute. Any medicines whose scheduled time matches the
current local minute AND whose recurrence matches today (daily / specific
weekdays / alternate-day / monthly) are bundled into ONE phone call, so she
isn't called separately for every pill due at the same time of day.
"""

import datetime
import os

from apscheduler.schedulers.blocking import BlockingScheduler
from dotenv import load_dotenv

import retell_client
import schedule_store
from notify_fallback import notify

load_dotenv()


def time_label_for(hhmm: str) -> str:
    hour = int(hhmm.split(":")[0])
    if hour < 12:
        return "morning"
    if hour < 17:
        return "afternoon"
    return "evening"


def format_medicine_list(medicines: list) -> str:
    parts = []
    for m in medicines:
        line = f"{m['name']} -- {m['dosage']}"
        if m["notes"]:
            line += f" ({m['notes']})"
        parts.append(line)
    return "; ".join(parts)


def trigger_due_calls():
    now = datetime.datetime.now()
    now_hhmm = now.strftime("%H:%M")
    due = schedule_store.get_due_medicines(now_hhmm, now.date())

    if not due:
        return

    try:
        call = retell_client.create_phone_call(
            from_number=os.environ["RETELL_FROM_NUMBER"],
            to_number=os.environ["MOM_PHONE_NUMBER"],
            agent_id=os.environ["RETELL_AGENT_ID"],
            dynamic_variables={
                "medicine_list": format_medicine_list(due),
                "time_label": time_label_for(now_hhmm),
            },
        )
        schedule_store.log_call_triggered(
            medicine_names=[m["name"] for m in due],
            scheduled_time=now_hhmm,
            call_id=call["call_id"],
            triggered_at=now.isoformat(),
        )
        names = ", ".join(m["name"] for m in due)
        print(f"[{now.isoformat()}] Triggered call {call['call_id']} for: {names}")
    except Exception as e:
        names = ", ".join(m["name"] for m in due)
        notify(
            f"Failed to place reminder call for {names} at {now_hhmm}: {e}",
            title="Mom Medicine -- call failed to start",
        )
        print(f"[{now.isoformat()}] ERROR triggering call: {e}")


if __name__ == "__main__":
    schedule_store.init_db()
    scheduler = BlockingScheduler()
    scheduler.add_job(trigger_due_calls, "cron", minute="*")
    print("Scheduler running. Checking every minute for due medicines... (Ctrl+C to stop)")
    try:
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        pass
