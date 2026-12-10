"""Shared Google Gemini API client with deterministic Demo Mode fallback."""

from __future__ import annotations

import json
import logging
from typing import Any, Callable

from backend.config import settings

logger = logging.getLogger("resqswarm.gemini")

FALLBACK_MODELS = ("gemini-3.5-flash", "gemini-3.5-flash-lite")


def _extract_json(text: str) -> dict[str, Any]:
    """Parse JSON from model text, stripping markdown code fences if present."""
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("Expected JSON object from Gemini response.")
    return parsed


def run_with_gemini_or_demo(
    system_instruction: str,
    prompt: str,
    fallback_fn: Callable[[], dict[str, Any]],
    required_keys: list[str] | None = None,
) -> tuple[dict[str, Any], str]:
    """
    Execute an agent reasoning step with Google Gemini if GEMINI_API_KEY is configured.
    Falls back cleanly to deterministic Demo Mode when the key is missing or API calls fail.

    Returns:
        (result_dict, mode) where mode is "gemini" or "demo".
    """
    deterministic_result = fallback_fn()

    if not settings.is_gemini_configured:
        return deterministic_result, "demo"

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY,
            http_options=types.HttpOptions(timeout=20000),
        )
        candidate_models: list[str] = [settings.GEMINI_MODEL]
        for fallback_model in FALLBACK_MODELS:
            if fallback_model not in candidate_models:
                candidate_models.append(fallback_model)

        last_exc: Exception | None = None
        for model_name in candidate_models:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        temperature=0.2,
                        response_mime_type="application/json",
                    ),
                )
                raw_text = response.text or ""
                ai_data = _extract_json(raw_text)

                if required_keys:
                    for key in required_keys:
                        if key not in ai_data:
                            raise ValueError(f"Missing expected key '{key}' in Gemini output")

                # Merge Gemini narrative/analysis fields onto deterministic operational facts
                # so operational invariants (blocked routes, exact stock counts, safety labels) stay accurate.
                merged = {**deterministic_result, **ai_data}
                return merged, "gemini"
            except Exception as exc:
                last_exc = exc
                continue

        if last_exc:
            raise last_exc
        return deterministic_result, "demo"
    except Exception as exc:
        logger.warning(
            "Gemini API unavailable or failed (%s); falling back to Demo Mode.",
            type(exc).__name__,
        )
        return deterministic_result, "demo"
