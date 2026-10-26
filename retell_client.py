"""Thin wrapper around the Retell AI REST API.

Docs used as source of truth:
  https://docs.retellai.com/api-references/create-retell-llm
  https://docs.retellai.com/api-references/create-agent
  https://docs.retellai.com/api-references/create-phone-call
  https://docs.retellai.com/features/post-call-analysis-consumption
"""

import os

import requests

BASE_URL = "https://api.retellai.com"


def _headers() -> dict:
    api_key = os.environ["RETELL_API_KEY"]
    return {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }


def create_llm(general_prompt: str, begin_message: str, model: str, general_tools: list = None) -> dict:
    payload = {
        "model": model,
        "start_speaker": "agent",
        "begin_message": begin_message,
        "general_prompt": general_prompt,
    }
    if general_tools:
        payload["general_tools"] = general_tools
    resp = requests.post(f"{BASE_URL}/create-retell-llm", headers=_headers(), json=payload, timeout=30)
    resp.raise_for_status()
    return resp.json()


def update_llm(llm_id: str, general_prompt: str, begin_message: str, general_tools: list = None) -> dict:
    payload = {
        "begin_message": begin_message,
        "general_prompt": general_prompt,
    }
    if general_tools:
        payload["general_tools"] = general_tools
    resp = requests.patch(f"{BASE_URL}/update-retell-llm/{llm_id}", headers=_headers(), json=payload, timeout=30)
    resp.raise_for_status()
    return resp.json()


def update_agent(agent_id: str, **fields) -> dict:
    """PATCH any agent fields (language, voice_id, end_call_after_silence_ms, ...). None values are skipped."""
    payload = {k: v for k, v in fields.items() if v is not None}
    resp = requests.patch(f"{BASE_URL}/update-agent/{agent_id}", headers=_headers(), json=payload, timeout=30)
    resp.raise_for_status()
    return resp.json()


def create_agent(
    llm_id: str,
    voice_id: str,
    agent_name: str,
    language: str,
    webhook_url: str,
    post_call_analysis_data: list,
    voicemail_text: str,
) -> dict:
    payload = {
        "response_engine": {"type": "retell-llm", "llm_id": llm_id},
        "voice_id": voice_id,
        "agent_name": agent_name,
        "language": language,
        "webhook_url": webhook_url,
        "webhook_events": ["call_ended", "call_analyzed"],
        "post_call_analysis_data": post_call_analysis_data,
        "post_call_analysis_model": "gpt-4.1-mini",
        "end_call_after_silence_ms": 10000,
        "max_call_duration_ms": 60000,
        "ring_duration_ms": 60000,
        "voicemail_option": {
            "action": {"type": "static_text", "text": voicemail_text}
        },
    }
    resp = requests.post(f"{BASE_URL}/create-agent", headers=_headers(), json=payload, timeout=30)
    resp.raise_for_status()
    return resp.json()


def create_phone_call(
    from_number: str,
    to_number: str,
    agent_id: str,
    dynamic_variables: dict,
) -> dict:
    payload = {
        "from_number": from_number,
        "to_number": to_number,
        "override_agent_id": agent_id,
        "retell_llm_dynamic_variables": dynamic_variables,
    }
    resp = requests.post(f"{BASE_URL}/v2/create-phone-call", headers=_headers(), json=payload, timeout=30)
    resp.raise_for_status()
    return resp.json()


def get_call(call_id: str) -> dict:
    resp = requests.get(f"{BASE_URL}/v2/get-call/{call_id}", headers=_headers(), timeout=30)
    resp.raise_for_status()
    return resp.json()
