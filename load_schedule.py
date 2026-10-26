"""Loads a schedule JSON file into the local database.

Usage:  python load_schedule.py schedule.json
"""

import sys

from dotenv import load_dotenv

import schedule_store

load_dotenv()

if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "schedule.json"
    schedule_store.init_db()
    schedule_store.load_schedule_from_json(path)
    for med in schedule_store.get_all_medicines():
        print(f"{med['time']}  {med['name']} ({med['dosage']}) -- {med['notes']}")
