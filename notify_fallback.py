"""Free, signup-less push notification to the caregiver via ntfy.sh.

Install the ntfy app (iOS/Android) or open https://ntfy.sh/<NTFY_TOPIC> in a
browser and subscribe, so these alerts actually reach you.
"""

import os

import requests


def notify(message: str, title: str = "Mom Medicine") -> None:
    topic = os.environ.get("NTFY_TOPIC")
    if not topic:
        print(f"[NTFY_TOPIC not set, would have sent] {title}: {message}")
        return
    try:
        requests.post(
            f"https://ntfy.sh/{topic}",
            data=message.encode("utf-8"),
            headers={"Title": title, "Priority": "high"},
            timeout=10,
        )
    except requests.RequestException as e:
        print(f"[notify_fallback] failed to send ntfy notification: {e}")
