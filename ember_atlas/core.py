import hashlib
import json
import os
import sqlite3
import time
from collections.abc import Mapping
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request

from .meter import estimate, metered_response

MODEL = "muse-ember-1.0"
ENDPOINT = "https://api.meta.ai/v1/responses"
SCHEMA = "interactions.v1"
RELATIONS_SCHEMA = "relations.v1"
MODES = {"action", "intention", "request", "claim"}
EFFECTS = {"enables", "constrains", "unclear"}
PROMPT = """Extract evidence-backed interpersonal interactions in TARGET only. CONTEXT and ALIASES are for reference resolution only. Do not import facts from memory. Use short Traditional Chinese for descriptions, and the supplied canonical names or the text's own names for people. Return JSON {"interactions":[...]}.
An interaction is one directed proposition. Use these keys:
actor: the person or group acting, requesting, intending or claiming; target: the affected person or group, or the person an intention is about. Use null for an unresolved or genuinely absent participant. An addressee of speech can differ from the goal of a stated intention.
action: a short open-vocabulary description; object: the resource, topic or object at stake (string or null); mode: action (including actual provision of an invitation or access), intention (a stated desire, allegiance or conditional plan), request (asked of a target, not necessarily carried out), or claim (speaker's other assertion). If a speech act reveals a distinct intention, represent the intention separately.
effect: enables, constrains or unclear, from the target's perspective in that specific interaction. A resource actually granted can enable; a demand can constrain if obeyed. Do not infer emotions, alliances, outcomes or global moral ratings. Intentions to reach someone do not in themselves help that person.
attributed_to: named source of the statement, or null for narrated conduct. paragraph_id: one TARGET id. quote: a short, exact contiguous substring from that paragraph with enough detail to check the action. Preserve original punctuation. Resolve pronouns with earlier supplied text, never with later paragraphs. Preserve separate requests with different objects. Skip generic commentary. Empty list is valid."""


def _json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def _paragraphs(text):
    if isinstance(text, str):
        parts = [p.strip() for p in text.split("\n\n") if p.strip()]
        text = {f"P{i:04}": p for i, p in enumerate(parts, 1)}
    if not isinstance(text, Mapping) or not text:
        raise ValueError("Supply non-empty prose or an ordered paragraph-ID mapping")
    rows = list(text.items())
    if not all(isinstance(k, str) and k.strip() and isinstance(v, str) and v.strip() for k, v in rows):
        raise ValueError("Paragraph IDs and texts must be nonempty strings")
    return rows


def _chunks(rows, limit):
    batch, size = [], 0
    for pid, paragraph in rows:
        if len(paragraph) > limit:
            raise ValueError(f"Split {pid} into smaller numbered paragraphs or increase batch_chars")
        if size + len(paragraph) > limit and batch:
            yield batch
            batch, size = [], 0
        batch.append((pid, paragraph))
        size += len(paragraph)
    if batch:
        yield batch


def _call(prompt, model, key, *, cost_dir=".ember-atlas/costs", source="sdk", **scope):
    if not key:
        raise ValueError("Set META_API_KEY or pass api_key for uncached inputs")
    body = {"model": model, "input": prompt, "reasoning": {"effort":"low"}, "max_output_tokens": 8000}
    req = Request(ENDPOINT, data=_json(body).encode(), headers={"Authorization":"Bearer "+key, "Content-Type":"application/json"})
    start = time.monotonic()
    sent = datetime.now(timezone.utc).isoformat()
    result, _, _ = metered_response(req, model=model, source=source, timeout=180, directory=cost_dir, **scope)
    if result.get("status") != "completed":
        raise RuntimeError(f"Incomplete Ember response: {result.get('id')}")
    reply = "".join(p["text"] for item in result["output"] for p in item.get("content",[]) if p["type"]=="output_text").strip()
    if reply.startswith("```") and reply.endswith("```"):
        reply = reply.split("\n",1)[1][:-3]
    return {"interactions":json.loads(reply)["interactions"], "response_id":result["id"], "model":model,
            "usage":result["usage"], "sent_at":sent, "received_at":datetime.now(timezone.utc).isoformat(),
            "seconds":round(time.monotonic()-start,3)}


RELATIONS_PROMPT = """Extract distinct, useful directed relations supported by the TARGET text.
Both endpoints can be people, organizations, places, objects or concepts. Use CONTEXT only
to resolve references and use ALIASES for names. Do not add outside knowledge.
Return JSON {"interactions":[...]}. Each item needs actor (source name), target (destination name),
action (a concise predicate in the text's language), object (optional detail or null),
mode (action, request, intention, claim, or relation for descriptive facts),
effect (enables, constrains, or unclear), attributed_to (speaker or null), paragraph_id
(exact TARGET key), and quote (an exact contiguous substring of that paragraph).
Preserve direction, attribution, negation and uncertainty. Do not convert a belief into fact.
Return an empty list when the input supports no relations."""


def _validate(records, target, modes=MODES):
    if not isinstance(records, list):
        raise ValueError("Expected a list of interactions")
    for r in records:
        if (not isinstance(r, dict) or not isinstance(r.get("action"), str) or not r["action"].strip()
            or r.get("mode") not in modes or r.get("effect") not in EFFECTS
            or not isinstance(r.get("quote"), str) or not r["quote"].strip()
            or r.get("paragraph_id") not in target or r["quote"] not in target[r["paragraph_id"]]):
            raise ValueError(f"Invalid interaction or evidence span: {r!r}")
        for field in ("actor","target","object","attributed_to"):
            if field not in r or (r[field] is not None and not isinstance(r[field], str)):
                raise ValueError(f"Invalid {field}: {r!r}")


def scan(text, *, aliases=None, cache_dir=".ember-atlas", model=MODEL, api_key=None, batch_chars=4000,
         profile="interactions", chapter=None):
    """Scan ordered paragraphs. Reuse validated batches keyed by prompt, model and schema."""
    if batch_chars < 1:
        raise ValueError("batch_chars must be positive")
    if profile not in {"interactions", "relations"}:
        raise ValueError("profile must be interactions or relations")
    schema = RELATIONS_SCHEMA if profile == "relations" else SCHEMA
    instruction = RELATIONS_PROMPT if profile == "relations" else PROMPT
    modes = MODES | {"relation"} if profile == "relations" else MODES
    rows = _paragraphs(text)
    chunks = list(_chunks(rows, batch_chars))
    aliases = dict(aliases or {})
    if not all(isinstance(k,str) and isinstance(v,str) for k,v in aliases.items()):
        raise ValueError("aliases maps surface names to canonical names")
    path = Path(cache_dir)
    path.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path/"scan.sqlite3", timeout=300)
    address = chapter.address() if chapter is not None else None
    events, runs, previous = [], [], {}
    try:
        db.execute("CREATE TABLE IF NOT EXISTS batches (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        for batch in chunks:
            target = dict(batch)
            prompt = instruction+"\nALIASES\n"+_json(dict(sorted(aliases.items())))+"\nCONTEXT\n"+_json(previous)+"\nTARGET\n"+_json(target)
            key = hashlib.sha256(_json([schema,model,prompt]).encode()).hexdigest()
            with db:
                db.execute("BEGIN IMMEDIATE")
                row = db.execute("SELECT value FROM batches WHERE key=?", (key,)).fetchone()
                if row:
                    result = json.loads(row[0])
                else:
                    result = _call(prompt,model,api_key or os.getenv("META_API_KEY") or os.getenv("META_APIKEY"),
                                   cost_dir=path/"costs", chapter=address, target=list(target), batch_key=key)
                _validate(result["interactions"],target,modes)
                if not row:
                    db.execute("INSERT INTO batches VALUES (?,?)",(key,_json(result)))
            runs.append({k:v for k,v in result.items() if k!="interactions"} |
                        {"key":key,"target":list(target),"prompt":prompt,"cached":bool(row),"chapter":address,
                         "estimated_cost_usd":0 if row else estimate(model,result["usage"])})
            for n, raw in enumerate(result["interactions"],1):
                record = dict(raw, chapter=address, id=f"{key[:16]}/{n}")
                for field in ("actor","target","attributed_to"):
                    record[field] = aliases.get(record[field],record[field])
                events.append(record)
            pid, paragraph = batch[-1]
            previous = {pid:paragraph[-800:]}
    finally:
        db.close()
    return {"schema":schema,"model":model,"chapter":address,"paragraphs":dict(rows),"interactions":events,"runs":runs}


def graph(result, focus=None, lens=None):
    """Project local records into directed edges. lens filters direction, mode and effect."""
    lens = dict(lens or {})
    if result.get("schema") not in {SCHEMA, RELATIONS_SCHEMA} or lens.keys()-{"direction","mode","effect"}:
        raise ValueError("Unsupported schema or lens")
    direction = lens.get("direction","both")
    if direction not in {"in","out","both"} or (focus is None and direction!="both"):
        raise ValueError("Directional lenses require a focus")
    modes = MODES | {"relation"} if result["schema"] == RELATIONS_SCHEMA else MODES
    for key, allowed in (("mode",modes),("effect",EFFECTS)):
        if key in lens and lens[key] not in allowed:
            raise ValueError(f"Unknown {key}")
    edges = {}
    nodes = {focus:None} if focus else {}
    for r in result["interactions"]:
        a,b = r["actor"],r["target"]
        if not a or not b or (focus and focus not in (a,b)):
            continue
        if direction=="in" and b!=focus or direction=="out" and a!=focus:
            continue
        if any(key in lens and r[key]!=lens[key] for key in ("mode","effect")):
            continue
        nodes.update({a:None,b:None})
        edges.setdefault((a,b),[]).append(r["id"])
    return {"nodes":list(nodes),"edges":[{"actor":a,"target":b,"interaction_ids":ids} for (a,b),ids in edges.items()]}
