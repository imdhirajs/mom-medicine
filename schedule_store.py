"""SQLite storage for the medicine schedule and the call log.

Recurrence types (stored as JSON in the `recurrence` column):
  {"type": "daily"}
  {"type": "weekly", "days": ["Mon", "Tue", ...]}           -- specific weekdays only
  {"type": "alternate", "anchor_date": "YYYY-MM-DD"}        -- every other day from anchor
  {"type": "monthly", "day_of_month": 14}                   -- one day each month
"""

import datetime
import json
import os
import sqlite3
from contextlib import contextmanager

DB_PATH = os.environ.get("DB_PATH", "./mom_medicine.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    dosage TEXT,
    time TEXT NOT NULL,      -- "HH:MM", 24h, local time
    notes TEXT,
    recurrence TEXT NOT NULL DEFAULT '{"type": "daily"}'
);

CREATE TABLE IF NOT EXISTS call_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    triggered_at TEXT NOT NULL,
    medicine_name TEXT NOT NULL,
    scheduled_time TEXT NOT NULL,
    call_id TEXT,
    status TEXT NOT NULL DEFAULT 'triggered',  -- triggered | ended | analyzed | escalated
    disconnection_reason TEXT,
    confirmed TEXT,            -- 'yes' | 'no' | 'unclear' | NULL
    raw_analysis TEXT
);
"""


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    with get_db() as conn:
        conn.executescript(SCHEMA)


def load_schedule_from_json(path: str):
    """Replace the medicines table with the contents of a schedule JSON file."""
    with open(path) as f:
        data = json.load(f)
    with get_db() as conn:
        conn.execute("DELETE FROM medicines")
        for m in data["medicines"]:
            conn.execute(
                "INSERT INTO medicines (name, dosage, time, notes, recurrence) VALUES (?, ?, ?, ?, ?)",
                (
                    m["name"],
                    m.get("dosage", ""),
                    m["time"],
                    m.get("notes", ""),
                    json.dumps(m.get("recurrence", {"type": "daily"})),
                ),
            )


def get_all_medicines():
    with get_db() as conn:
        rows = [dict(row) for row in conn.execute("SELECT * FROM medicines ORDER BY time")]
    for row in rows:
        row["recurrence"] = json.loads(row["recurrence"])
    return rows


_WEEKDAY_ABBR = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def is_due_today(recurrence: dict, today: datetime.date) -> bool:
    rtype = recurrence.get("type", "daily")
    if rtype == "daily":
        return True
    if rtype == "weekly":
        return _WEEKDAY_ABBR[today.weekday()] in recurrence.get("days", [])
    if rtype == "alternate":
        anchor = datetime.date.fromisoformat(recurrence["anchor_date"])
        return (today - anchor).days % 2 == 0
    if rtype == "monthly":
        return today.day == recurrence.get("day_of_month")
    return False


def get_due_medicines(time_hhmm: str, today: datetime.date):
    return [
        m
        for m in get_all_medicines()
        if m["time"] == time_hhmm and is_due_today(m["recurrence"], today)
    ]


def log_call_triggered(medicine_names: list, scheduled_time: str, call_id: str, triggered_at: str):
    """Logs one row per medicine covered by this call, all sharing the same call_id
    so the webhook's later UPDATE ... WHERE call_id = ? updates every one of them."""
    with get_db() as conn:
        for name in medicine_names:
            conn.execute(
                "INSERT INTO call_log (triggered_at, medicine_name, scheduled_time, call_id, status) "
                "VALUES (?, ?, ?, ?, 'triggered')",
                (triggered_at, name, scheduled_time, call_id),
            )


def update_call_by_id(call_id: str, **fields):
    if not fields:
        return
    cols = ", ".join(f"{k} = ?" for k in fields)
    values = list(fields.values()) + [call_id]
    with get_db() as conn:
        conn.execute(f"UPDATE call_log SET {cols} WHERE call_id = ?", values)


def get_call_log_entry(call_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM call_log WHERE call_id = ?", (call_id,)).fetchone()
        return dict(row) if row else None
