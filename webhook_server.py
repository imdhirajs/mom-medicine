"""Receives Retell's call_ended / call_analyzed webhooks.

Run with:  uvicorn webhook_server:app --host 0.0.0.0 --port 8000
For local testing, expose it with:  ngrok http 8000
and put the printed https URL + "/retell-webhook" into RETELL_WEBHOOK_URL
in .env *before* running setup_retell.py (the agent needs to be created
with that webhook URL already set).
"""

import datetime
import os

from dotenv import load_dotenv
from fastapi import FastAPI, Request

import schedule_store
from notify_fallback import notify

load_dotenv()
schedule_store.init_db()

app = FastAPI()

# Disconnection reasons that mean she never actually engaged with the call.
NO_ENGAGEMENT_REASONS = {
    "dial_no_answer",
    "dial_busy",
    "dial_failed",
    "voicemail_reached",
    "call_transfer",
}


@app.post("/retell-webhook")
async def retell_webhook(request: Request):
    body = await request.json()
    event = body.get("event")
    call = body.get("call", {})
    call_id = call.get("call_id")

    if event == "call_ended":
        reason = call.get("disconnection_reason")
        schedule_store.update_call_by_id(call_id, status="ended", disconnection_reason=reason)

        if reason in NO_ENGAGEMENT_REASONS:
            entry = schedule_store.get_call_log_entry(call_id)
            med_name = entry["medicine_name"] if entry else "a medicine"
            notify(
                f"No answer / no engagement for the {med_name} reminder call (reason: {reason}). "
                f"You may want to check on her directly.",
                title="Mom Medicine -- missed call",
            )
            schedule_store.update_call_by_id(call_id, status="escalated")

    elif event == "call_analyzed":
        analysis = call.get("call_analysis", {}) or {}
        custom = analysis.get("custom_analysis_data", {}) or {}
        confirmed = custom.get("medicine_taken_confirmation", "unclear")
        concern = custom.get("health_concern_flag", "none")

        schedule_store.update_call_by_id(
            call_id,
            status="analyzed",
            confirmed=confirmed,
            raw_analysis=str(analysis),
        )

        entry = schedule_store.get_call_log_entry(call_id)
        med_name = entry["medicine_name"] if entry else "a medicine"

        if confirmed != "yes":
            notify(
                f"{med_name}: she did NOT clearly confirm taking it (result: {confirmed}). "
                f"Summary: {analysis.get('call_summary', '')}",
                title="Mom Medicine -- please follow up",
            )
            schedule_store.update_call_by_id(call_id, status="escalated")

        if concern and concern != "none":
            notify(f"She mentioned: {concern}", title="Mom Medicine -- health note")

    return {"ok": True}


@app.get("/health")
async def health():
    return {"status": "ok", "time": datetime.datetime.now().isoformat()}
