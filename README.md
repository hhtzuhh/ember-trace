# ember-trace

ember-trace uses Meta’s Muse Ember to turn large collections of text into an interactive graph of who does what to whom. It splits each work into passages and scans them in parallel. Each connection links back to the paragraph that supports it, so readers can follow a character across books and check the evidence themselves.

We scanned **45 works** from Honoré de Balzac’s *The Human Comedy*. Recorded usage came to **7,737,235 input tokens** and **8,562,881 output tokens**, at an estimated cost of **US$5.02**. In one timed run, the scanner processed **4,240 paragraphs across 10 of those works in 2 minutes 34 seconds**.

**[Watch the 3-minute demo on YouTube](https://www.youtube.com/watch?v=MZjp25KCT8c)**

[![Watch the demo: Horace Bianchon selected in the Balzac universe, with his appearances across nine works](docs/balzac-explorer.png)](https://www.youtube.com/watch?v=MZjp25KCT8c)

## Run the demo

From the root of this repository, start the local server with Node.js 22 or later. It uses Node’s built-in modules and the bundled Three.js renderer.

```sh
node scripts/serve.mjs
```

Open the [Balzac universe](http://127.0.0.1:8127/index.html?work=all). The default port is 8127. You can set the `PORT` environment variable to use another port.

1. Search for **Horace Bianchon** and select him. The camera moves to his connections. The colored labels in the details panel show the works in which he appears.
2. Choose **Father Goriot** in the Works panel. Pick a connection, expand a quotation, then open **Full paragraph** to read the surrounding text.
3. Open **Scan report** to compare the recorded requests, tokens and estimated cost by work. The report covers 2,599 work-level requests, including retries. Two requests lacked usage figures. The cross-work identity pilot is reported separately. [Per-work usage data](dist/work-usage.json)

![Scan report showing 45 works, 16,300,116 recorded tokens and an estimated API cost of $5.0240](docs/scan-usage.png)

## Explore the saved Alice scan

Open [Alice’s Adventures in Wonderland](http://127.0.0.1:8127/custom.html?universe=23830cb9-a803-4c1e-80c7-d63dfeb9ea22) in **Custom universes**. The first visit loads the original 12 chapters, 500 interactions and 36 request receipts into this browser. Choose **Reading tools → Sources and scan records** to inspect usage, cost and retries. **Add text** opens the same universe in the scanner with its 32 completed batches available for reuse.

## Build your own universe

To enable new scans, copy `.env.example` to `.env` at the repository root, fill in the local setting, and restart the server.

Open [Scan text](http://127.0.0.1:8127/library.html). Choose **New universe**, then drop a TXT or Markdown file or paste a passage. A full English copy of *Alice’s Adventures in Wonderland* is included. [Sample text](examples/alice.txt)

Open **Custom universes** to switch between your graphs. **Add text** preselects the current universe as the destination. You can append chapters, explicitly replace an existing chapter, pause and resume, or reuse completed batches. Text, progress and receipts live in IndexedDB in the browser profile and origin where you ran the scan. Use the same hostname and port when you return.

## What a connection means

The scanner splits text at chapter and paragraph boundaries, batches long passages, and gives Ember a short span of preceding text for context. Each extracted interaction has an actor, a target, an action, a mode, an effect and a quotation. The scanner checks that the quotation occurs in the specified source segment before including the record. Open a link to inspect the individual records behind it.

Arrows show the direction of recorded interactions. A character can help someone in one passage and constrain them in another. The quotation check establishes where the words came from. Readers can inspect the passage to judge the model’s interpretation. The Balzac atlas includes explicit cross-work identity evidence. In uploaded universes, different spellings of a name can remain separate nodes.

In *The Atheist’s Mass*, Desplein guides Bianchon’s medical studies. In *Lost Illusions*, Bianchon describes caring for one of Desplein’s patients. The graph links the same two people to both passages.

![Demo still comparing Bianchon and Desplein in The Atheist’s Mass, paragraph 1, and Lost Illusions, paragraph 355](docs/bianchon-desplein.png)

## Inspect a completed scan with Python

The Python SDK provides `scan`, `graph` and `chapter_graph`. The following example runs offline from the repository root with Python 3.9 or later and the standard library. It prints one relationship from the first chapter of *Alice* alongside its evidence.

```python
import json
from pathlib import Path
from ember_atlas import chapter_graph

book = json.loads(Path("examples/alice-scan.json").read_text(encoding="utf-8"))
view = chapter_graph(
    book["chapters"], collection="Wonderland", book=book["title"], chapters=[1]
)
edge = view["edges"][0]
record = view["evidence"][edge["interaction_ids"][0]]
print(edge["actor"], "→", edge["target"])
print(record["paragraph_id"], record["quote"])
```

The full-book test started with chapter one and appended the remaining eleven chapters to the same universe. It produced 500 interactions in 32 completed batches. The 36 request receipts include retries and total approximately US$0.05599 in estimated cost. The export preserves the chapter, batch, paragraph ID and literal quotation for each interaction. [Completed scan and receipts](examples/alice-scan.json)

Use `graph(result)` to query a saved scan locally. The SDK caches validated batches in SQLite under `.ember-atlas/`. A saved SDK result from *The Vicar of Tours* is included for offline use with `graph`. [Saved result](examples/vicar-scan.json) · [SDK implementation](ember_atlas/core.py)

## Repository guide

| Path | Contents |
| --- | --- |
| `dist/` | Browser application, Three.js explorer, Balzac texts, graph data and usage reports |
| `dist/studio/` | Upload interface, chapter splitting, scan queue, browser storage and custom-universe adapter |
| `worker/scan.mjs` | Same-origin endpoint for Meta requests, extraction validation and usage receipts |
| `scripts/` | Local server and optional single-worker build. Run `node scripts/build-worker.mjs` to generate `dist/server/index.js` |
| `ember_atlas/` | Python extraction, metering, chapter addressing and offline graph queries |
| `evaluation/identity/` | Cross-book pilot questions, reference labels, model verdicts and cited evidence |

The identity pilot tested 30 pairs of passages. Ember agreed with 28 of the 30 reference verdicts. Codex prepared those reference labels before the run, and they await human review. The pilot report includes the individual cases so readers can inspect disagreements. [Pilot report](evaluation/identity/report.md) · [Case results](evaluation/identity/results.csv)

## Sources

The Balzac collection uses English editions from Project Gutenberg. Each work’s source link is available under **Reading tools → Sources and scan records**. The *Alice* example uses Lewis Carroll’s English text from Gutenberg ebook 11, obtained through its GITenberg mirror. The sample begins at chapter one and ends at the end of the story. [Project Gutenberg edition](https://www.gutenberg.org/ebooks/11) · [GITenberg source](https://github.com/GITenberg/Alice-s-Adventures-in-Wonderland_11) · [Project Gutenberg notice](notices/project-gutenberg.txt)

Three.js is bundled under its MIT license. [Three.js license](dist/vendor/three.LICENSE)
