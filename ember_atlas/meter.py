"""Durable per-attempt receipts for the Meta Responses API (USD estimates)."""
import io
import json
import os
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen

MODEL = "muse-ember-1.0"
PRICING = "https://dev.meta.ai/docs/pricing-rate-limits"
PRICE_VERSION = "Meta standard 2026-12-02"


def estimate(model, usage):
    if model != MODEL or not isinstance(usage, dict):
        return None
    inputs, outputs = usage.get("input_tokens"), usage.get("output_tokens")
    cached = (usage.get("input_tokens_details") or {}).get("cached_tokens")
    if not all(type(n) is int and n >= 0 for n in (inputs, outputs, cached)) or cached > inputs:
        return None
    # Rates per million tokens expressed in thousandths of a dollar.
    units = (inputs - cached) * 100 + cached * 4 + outputs * 500
    return units * (3 if inputs > 200_000 else 1) / 1_000_000_000


def metered_response(request, *, model, source, timeout, directory, **scope):
    """Write before sending, then record usage before any extraction can fail."""
    root = Path(os.environ.get("EMBER_COST_DIR") or directory)
    root.mkdir(parents=True, exist_ok=True)
    path = root / (uuid.uuid4().hex + ".json")
    receipt = dict(source=source, model=model, **scope, sent_at=datetime.now(timezone.utc).isoformat(),
                   status="pending", pricing=PRICE_VERSION, estimated_cost_usd=None)

    def persist():
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(receipt, ensure_ascii=False))
        tmp.replace(path)

    persist()
    started = time.monotonic()
    try:
        with urlopen(request, timeout=timeout) as response:
            status, raw = response.status, response.read()
        result = json.loads(raw)
        receipt.update(status=result.get("status", "received"), http_status=status,
                       response_id=result.get("id"), usage=result.get("usage"))
        return result, raw, status
    except HTTPError as exc:
        raw = exc.read()
        try:
            body = json.loads(raw)
        except (ValueError, UnicodeError):
            body = {}
        if isinstance(body, dict):
            receipt.update(response_id=body.get("id"), usage=body.get("usage"))
        receipt.update(status="http_error", http_status=exc.code)
        raise HTTPError(exc.url, exc.code, exc.reason, exc.headers, io.BytesIO(raw)) from exc
    except Exception as exc:
        receipt.update(status="error", error_type=type(exc).__name__)
        raise
    finally:
        receipt.update(received_at=datetime.now(timezone.utc).isoformat(),
                       elapsed_seconds=round(time.monotonic() - started, 6),
                       estimated_cost_usd=estimate(model, receipt.get("usage")))
        persist()
