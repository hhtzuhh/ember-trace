"""Stable chapter addresses and offline projections for one or more chapters."""
from dataclasses import asdict, dataclass
import json


@dataclass(frozen=True)
class Chapter:
    collection: str
    book: str
    number: int
    book_number: int = None

    def __post_init__(self):
        if not all(isinstance(v, str) and v.strip() for v in (self.collection, self.book)):
            raise ValueError("collection and book must have names")
        for value in (self.number,) if self.book_number is None else (self.number, self.book_number):
            if type(value) is not int or value < 1:
                raise ValueError("chapter and book numbers start at 1")

    def address(self):
        return {k: v for k, v in asdict(self).items() if v is not None}


def chapter_graph(scans, *, collection, book, chapters):
    """Select only endpoints of recorded interactions in the requested chapters."""
    wanted = set(chapters)
    for n in wanted:
        Chapter(collection, book, n)
    found, nodes, edges, evidence = set(), {}, {}, {}
    for scan in scans:
        loc = scan.get("chapter") or {}
        number = loc.get("number")
        if (loc.get("collection"), loc.get("book")) != (collection, book) or number not in wanted:
            continue
        found.add(number)
        for r in scan["interactions"]:
            a, b = r["actor"], r["target"]
            if not a or not b:
                continue
            key = json.dumps([collection, book, number, r["id"]], ensure_ascii=False, separators=(",", ":"))
            if key in evidence:
                continue
            nodes.update({a: None, b: None})
            edges.setdefault((a,b), []).append(key)
            evidence[key] = dict(r, chapter=loc)
    if wanted-found:
        raise ValueError(f"Chapters absent from {book}: {sorted(wanted-found)}")
    return {"nodes": list(nodes), "edges": [
        {"actor": a, "target": b, "interaction_ids": ids} for (a,b),ids in edges.items()
    ], "evidence": evidence}
