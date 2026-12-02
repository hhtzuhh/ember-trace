"use strict";

async function loadBalzac() {
  if (["#records", "#logs"].includes(location.hash)) {
    history.replaceState(null, "", location.pathname + location.search + "#sources");
  }

  const groups = new Set(["the Jesuits", "the Radicals in Tours", "Monsieur and Madame Ragon",
    "Friends in the quarter", "Cesar and Madame Birotteau", "his tenants", "Bank of France", "House of Popinot",
    "the creditors", "creditors", "Messrs. Matifat", "Messrs. Guillaume", "house of Nucingen", "house of Keller"]);
  const relationLabel = type => type.replaceAll("_", " ").toLowerCase();
  function el(tag, text, className) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function button(text, action) {
    const entry = el("button", text);
    entry.type = "button";
    entry.addEventListener("click", action);
    return entry;
  }

  function option(value, label) {
    const entry = el("option", label);
    entry.value = value;
    return entry;
  }

  const params = new URLSearchParams(location.search);
  const isUniverse = !params.has("work") || params.get("work") === "all";
  const catalog = window.balzacCatalog || [];
  const requestedWork = params.get("work");
  const entryWork = requestedWork === "cesar" || catalog.some(w => w.id === requestedWork) ? requestedWork : "book";
  const extraWorks = await Promise.all(catalog.map(async work => {
    if (!isUniverse && work.id !== entryWork) return {...work, chapters:[]};
    const response = await fetch("balzac/"+work.id+".json");
    if (!response.ok) throw new Error(work.english);
    const {chapters,instructions} = await response.json();
    for (const ch of chapters) for (const batch of ch.batches) batch.instruction = instructions[batch.instructionId];
    return {...work,chapters};
  }));
  const works = [
    {id:"book", label:"The Vicar of Tours", color:"#b5a1ec", english:"The Vicar of Tours",
      url:"https://www.gutenberg.org/ebooks/1345", chapters:book},
    {id:"cesar", label:"César Birotteau", color:"#e4b86e", english:"Rise and Fall of César Birotteau",
      url:"https://www.gutenberg.org/ebooks/1942", chapters:cesarPassages}, ...extraWorks
  ];
  const byWork = new Map(works.map(w => [w.id,w]));
  let active = isUniverse ? (byWork.has(params.get("filter")) ? params.get("filter") : "all") : entryWork;
  const isGroup = id => id.startsWith("Monsieur and Madame ") || groups.has(id);
  const types = [
    {id:"Person", label:"Person", color:"#b5a1ec"},
    {id:"Group", label:"Group", color:"#88cebf"}
  ];
  const highlights = [
    {key:"family", title:"Meet the family", chapter:2, range:["P002","P004"]},
    {key:"letter", title:"Letters between brothers", chapter:12, range:["P024","P033"]}
  ];
  // Explicit cross-work identity evidence; each entry records its original book ID and paragraph.
  // A later book can join only through its own reviewed entry, even when its display name matches.
  const identities = [
    {id:"Abbe Birotteau", members:{book:[3,"P073","the said Francois Birotteau"],cesar:[2,"P002","Ordained priest, Francois Birotteau"]}},
    {id:"Madame de Listomere", members:{book:[1,"P002","Madame de Listomere"],cesar:[12,"P031","I went to Madame de Listomere"]}},
    {id:"Abbe Chapeloud", members:{book:[1,"P009","The late Abbe Chapeloud"],cesar:[12,"P033","Our excellent Abbe Chapeloud"]}},
    {id:"Napoleon", members:{book:[1,"P009","When Napoleon restored the Catholic worship"],cesar:[7,"P055","the Emperor Napoleon at Compiegne"]}}
  ];
  identities.push(...(window.balzacIdentities || []));
  const membership = new Map(works.map(w=>[w.id,new Map()]));
  for(const identity of identities) {
    for(const workId of Object.keys(identity.members)) membership.get(workId).set(identity.id,identity);
  }
  function nodeId(workId, localId) {
    return isUniverse ? membership.get(workId).get(localId)?.id ?? workId + "/" + localId : localId;
  }
  const chapterKey = ch => String(ch.address?.number ?? ch.chapter);
  const chapterTitle = ch => ch.workId === "book" ? ["Chapter I","Chapter II","Chapter III","Chapter IV"][ch.number-1] : ch.chapter;
  for (const work of works) {
    work.chapters = work.chapters.map((chapter, index) => ({...chapter, workId:work.id, number:index+1}));
  }
  const activeWorks = () => active === "all" ? works : [byWork.get(active)];
  function newScope(work, query = new URLSearchParams()) {
    const items = work.chapters;
    const progress = items.findIndex(ch => chapterKey(ch) === query.get("chapter")) + 1 || items.length;
    const chosen = new Set((query.get("chapters") || "").split(",").map(Number).filter(n => Number.isInteger(n) && n>0 && n<=items.length));
    return {
      progress, chosen, mode:chosen.size ? "custom" : query.get("only")==="1" ? "single" : "cumulative",
      passage:work.id === "cesar" ? highlights.find(p => p.key === query.get("passage")) || null : null
    };
  }
  const scopes = new Map(works.map(w => [w.id,newScope(w, w.id === active ? params : undefined)]));
  function chapterList(work) {
    if (active === "all") return work.chapters;
    const {mode, chosen, progress, passage} = scopes.get(work.id);
    if (passage) return work.chapters.filter(ch => ch.number === passage.chapter);
    if (mode === "single") return [work.chapters[progress - 1]];
    if (mode === "custom") return work.chapters.filter(ch => chosen.has(ch.number));
    return work.chapters.slice(0, progress);
  }
  const currentChapters = () => activeWorks().flatMap(chapterList);
  const currentPassage = () => active === "all" ? null : scopes.get(active).passage;
  const scopeNumbers = () => currentChapters().map(ch => ch.number);
  function scopeLabel() {
    if (active === "all") return works.length+" works · "+currentChapters().length+" chapters";
    const work = byWork.get(active), chapters = chapterList(work);
    if (currentPassage()) return currentPassage().title;
    if (chapters.length === work.chapters.length) return active === "cesar" ? "All 14 chapters" : active === "book" ? "All four chapters" : "Full text · "+chapters.length+" sections";
    if (chapters.length === 1) return chapterTitle(chapters[0]);
    if (scopes.get(active).mode === "cumulative") return chapterTitle(chapters[0])+" to "+chapterTitle(chapters.at(-1));
    return chapters.map(chapterTitle).join(", ");
  }
  function saveScope() {
    const url = new URL(location.href);
    for (const key of ["chapter","chapters","only","passage","filter"]) url.searchParams.delete(key);
    if (isUniverse && active !== "all") url.searchParams.set("filter",active);
    if (active !== "all") {
      const work = byWork.get(active), {mode, chosen, progress, passage} = scopes.get(active);
      if (passage) url.searchParams.set("passage",passage.key);
      else if (mode === "custom") url.searchParams.set("chapters",[...chosen].sort((a,b)=>a-b).join(","));
      else if (mode === "single" || progress !== work.chapters.length) {
        url.searchParams.set("chapter",chapterKey(work.chapters[progress-1]));
        if (mode==="single") url.searchParams.set("only","1");
      }
    }
    history.replaceState(history.state,"",url);
  }
  function buildGraph(chapters, passage) {
    const nodes = new Map(), edges = new Map();
    const inScope = r => !passage || (r.paragraph_id >= passage.range[0] && r.paragraph_id <= passage.range[1]);
    function ensureNode(ch, localId) {
      const id = nodeId(ch.workId,localId);
      if (!nodes.has(id)) nodes.set(id,{id,localId,label:localId,type:isGroup(localId)?"Group":"Person",
        aliases:new Set(),workIds:new Set(),mentions:[],count:0});
      const n = nodes.get(id);
      n.workIds.add(ch.workId);
      return n;
    }
    for (const ch of chapters) {
      for (const m of ch.mentions) {
        if (!inScope(m)) continue;
        const n=ensureNode(ch,m.id);
        n.aliases.add(m.name);
        n.mentions.push({...m,chapter:ch});
      }
      for (const r of ch.relations) {
        if (!inScope(r)) continue;
        const a=ensureNode(ch,r.a), b=ensureNode(ch,r.b);
        a.count++;
        if (a!==b) b.count++;
        a.aliases.add(r.subject); b.aliases.add(r.object);
        const id=JSON.stringify(isUniverse ? [ch.workId,a.id,b.id] : [a.id,b.id]);
        if (!edges.has(id)) edges.set(id,{id,workId:ch.workId,color:byWork.get(ch.workId).color,
          source:a.id,target:b.id,weight:0,records:[]});
        const edge=edges.get(id);
        edge.records.push({...r,chapter:ch}); edge.weight++;
      }
    }
    for (const n of nodes.values()) {
      if (n.localId === "Abbe Birotteau") { n.aliases.add("François Birotteau"); n.aliases.add("Francois Birotteau"); }
      if (n.localId === "Cesar Birotteau") n.aliases.add("César Birotteau");
      n.aliases = [...n.aliases]; n.workIds = [...n.workIds];
      n.workLabels = n.workIds.map(id=>byWork.get(id).label);
      n.workColors = n.workIds.map(id=>byWork.get(id).color);
      n.color = isUniverse ? n.workColors[0] : types.find(t=>t.id===n.type).color;
    }
    return {nodes:[...nodes.values()],edges:[...edges.values()]};
  }
  const full = buildGraph((isUniverse ? works : [byWork.get(entryWork)]).flatMap(w=>w.chapters));
  const fullById = new Map(full.nodes.map(n=>[n.id,n]));
  function scopedGraph() {
    const chapters=currentChapters(), passage=currentPassage();
    return !passage && (active === "all" || (!isUniverse && chapters.length === byWork.get(entryWork).chapters.length))
      ? full : buildGraph(chapters, passage);
  }
  let graph = scopedGraph(), redrawControls, notify;
  const labelForNode = id => fullById.get(id)?.label || id;
  function commit(focusId) {
    graph = scopedGraph();
    saveScope();
    redrawControls?.();
    notify?.();
    if (focusId) document.getElementById(focusId)?.focus();
  }
  function resetFilters() {
    if (isUniverse) active = "all";
    for(const w of works) scopes.set(w.id,newScope(w));
    commit();
  }
  function hrefFor(workId, localId) {
    const url = new URL("index.html",location.href);
    if (workId !== "book") url.searchParams.set("work",workId);
    else url.searchParams.set("work","vicar");
    if(localId) url.searchParams.set("person",localId);
    return url;
  }
  function chooseWork(workId) {
    if (workId !== "all" && !byWork.has(workId)) return;
    if (!isUniverse) {
      if (workId !== entryWork) location.assign(hrefFor(workId));
      return;
    }
    if (active === workId) return;
    active = workId;
    commit();
  }
  function mountControls(container, changed) {
    notify = changed;
    redrawControls = () => {
      container.replaceChildren();
      if (active === "all") {
        const choices=el("div",null,"chapter-grid");
        for(const work of works) choices.append(button(work.label,()=>chooseWork(work.id)));
        container.append(el("p","Select a work to choose its chapters."),choices);
        return;
      }
      const work=byWork.get(active), state=scopes.get(active);
      const modes=el("div",null,"scope-modes"), chapters=el("div",null,"chapter-grid");
      modes.setAttribute("role","group"); modes.setAttribute("aria-label","Chapter range");
      for(const [value,label] of [["cumulative","Through chapter"],["single","Single chapter"],["custom","Select chapters"]]) {
        const b=button(label,()=>{
          if (state.mode===value && !state.passage) return;
          const previous=chapterList(work).map(ch=>ch.number);
          state.chosen=new Set(previous); state.progress=Math.max(...previous); state.mode=value;
          state.passage=null; commit(b.id);
        });
        b.id="book-mode-"+value; b.setAttribute("aria-pressed",String(!state.passage && state.mode===value)); modes.append(b);
      }
      for(const ch of work.chapters) {
        const selected=state.mode==="custom" ? state.chosen.has(ch.number) : state.progress===ch.number;
        const b=button(chapterTitle(ch),()=>{
          state.passage=null;
          if (state.mode==="custom") {
            if(state.chosen.has(ch.number)) state.chosen.delete(ch.number);
            else state.chosen.add(ch.number);
          } else state.progress=ch.number;
          commit(b.id);
        });
        b.id="book-chapter-"+ch.number; b.setAttribute("aria-pressed",String(!state.passage && selected));
        b.disabled=!state.passage && state.mode==="custom" && selected && state.chosen.size===1;
        chapters.append(b);
      }
      container.append(el("h3","Reading scope"),modes,chapters);
      if (work.id==="cesar") {
        const choices=el("div",null,"chapter-grid");
        for(const h of highlights) {
          const b=button(h.title,()=>{state.passage=h;commit(b.id)});
          b.id="passage-"+h.key; b.setAttribute("aria-pressed",String(h===state.passage)); choices.append(b);
        }
        container.append(el("h3","Selected passages"),choices);
      }
    };
    redrawControls();
  }
  function disclosure(summary, className) {
    const details = el("details", null, className);
    details.append(el("summary", summary));
    return details;
  }

  function citation(record) {
    return (isUniverse ? byWork.get(record.chapter.workId).label + " · " : "") + record.chapter.chapter + " · " + record.paragraph_id;
  }

  function sourceBlock(record) {
    const fragment = document.createDocumentFragment();
    if (record.quote) {
      const quote = el("blockquote", record.quote, "quote");
      quote.lang = "en";
      fragment.append(quote);
    }
    const text = record.chapter.source[record.paragraph_id];
    if (!text) return fragment;
    const details = disclosure("Full paragraph");
    const body = el("p");
    body.lang = "en";
    const offset = record.quote ? text.indexOf(record.quote) : -1;
    if (offset < 0) {
      body.textContent = text;
      if (record.quote) fragment.append(el("small", "The quotation does not match the cited paragraph exactly.", "record-meta"));
    } else {
      body.append(text.slice(0, offset), el("mark", record.quote), text.slice(offset + record.quote.length));
    }
    details.append(body);
    {
      const link = el("a", "Read the English edition ↗");
      link.href = record.chapter.source_url || byWork.get(record.chapter.workId).url;
      link.target = "_blank";
      link.rel = "noopener";
      details.append(link);
    }
    if (record.batch) details.append(el("small", "Extraction batch " + record.batch, "record-meta"));
    if (record.raw_quote) details.append(el("small", "Punctuation omitted during extraction has been restored from the source.", "record-meta"));
    if (record.id && record.a) details.append(el("small", "Record " + record.id, "record-meta"));
    fragment.append(details);
    return fragment;
  }

  const statusLabels = {
    believed: "Character’s belief", reported: "Reported claim", attributed: "Attributed opinion", hypothetical: "Hypothetical", occurred: "Occurred"
  };
  function relationEvidence(edge) {
    const fragment = document.createDocumentFragment();
    for (const record of edge.records) {
      const isCesar = record.chapter.workId === "cesar";
      const typeName = relationLabel(record.type);
      const evidence = disclosure(citation(record) + " · " + typeName, "evidence-record");
      evidence.append(el("p", [record.a, typeName, record.b].join(" → ")));
      const qualifiers = [];
      if (!isCesar && record.chapter.chapter === "I" && record.type === "INSTRUCTED" && record.paragraph_id === "P034") qualifiers.push("Birotteau’s inference");
      if (!isCesar && record.type === "BROTHER_OF") qualifiers.push("The text uses brother for a fellow clergyman. Kinship is unconfirmed.");
      if (record.status) qualifiers.push(statusLabels[record.status] || record.status);
      if (record.attributed_to) qualifiers.push("Attributed to " + record.attributed_to);
      if (qualifiers.length) evidence.append(el("small", qualifiers.join(" · "), "record-meta"));
      evidence.append(sourceBlock(record));
      evidence.append(el("small", [record.subject, record.type, record.object].join(" · "), "record-meta"));
      fragment.append(evidence);
    }
    return fragment;
  }

  function section(title) {
    const content = el("section", null, "detail-section");
    content.append(el("h3", title));
    return content;
  }

  function renderDetail(container, node, api) {
    container.replaceChildren();
    if (!node) return;
    const aliases = node.aliases.filter(alias => alias !== node.localId);
    const mentions = node.mentions;
    const connections = api.visibleEdges.filter(e => e.source === node.id || e.target === node.id);
    const neighbors = new Map();
    for (const edge of connections) {
      const other = edge.source === node.id ? edge.target : edge.source;
      if (!neighbors.has(other)) neighbors.set(other, []);
      neighbors.get(other).push(edge);
    }

    const original = el("p",node.localId === "Abbe Birotteau" ? "François Birotteau" : node.localId,"record-meta");
    original.lang = "en";
    container.append(original);
    if (aliases.length) container.append(el("p", "Names in the text · " + aliases.join(", "), "record-meta"));

    const identity = membership.get(node.workIds[0]).get(node.localId);
    if (identity) {
      const block = section(isUniverse ? "Appearances across works" : "Also appears in");
      for (const workId of Object.keys(identity.members)) {
        const work = byWork.get(workId);
        if (!isUniverse && work.id === entryWork) continue;
        const link = el("a","View " + node.label + " in " + work.label + " →");
        link.href = hrefFor(work.id,node.localId);
        if (isUniverse) {
          const url = new URL(location.href);
          url.search = new URLSearchParams({work:"all",filter:work.id,person:node.id});
          link.href = url;
          link.addEventListener("click",e => {
            if (e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
            e.preventDefault();
            const singleScope = scopes.get(work.id);
            // Open the first in-scope occurrence even if a prior chapter filter excluded it.
            const hasAppearance = chapterList(work).some(ch => ch.mentions.some(m=>m.id === node.localId)
              || ch.relations.some(r=>r.a === node.localId || r.b === node.localId));
            if (!hasAppearance || singleScope.passage) scopes.set(work.id,newScope(work));
            chooseWork(work.id);
          });
        }
        const line = el("p"); line.append(link); block.append(line);
      }
      const basis = disclosure("Cross-work identity evidence");
      if (identity.reason) basis.append(el("p",identity.reason));
      for (const [workId, [number,pid,literal]] of Object.entries(identity.members)) {
        const work = byWork.get(workId), chapter = work.chapters[number-1] || work.previews[identity.id];
        const record = {chapter,paragraph_id:pid,quote:literal};
        basis.append(el("small",work.label+" · "+chapter.chapter+" · "+pid,"record-meta"),sourceBlock(record));
      }
      block.append(basis);
      container.append(block);
    }
    const displayed = new Set();
    if (!api.edge) for (const workId of node.workIds) {
      const lead = mentions.find(m => m.chapter.workId === workId);
      if (!lead) continue;
      displayed.add(lead);
      const sample = disclosure("First appearance in this selection · " + citation(lead), "detail-section");
      sample.open = true;
      sample.append(sourceBlock(lead));
      container.append(sample);
    }

    if (api.edge) {
      const edge = connections.find(connection => connection.id === api.edge.id);
      if (edge) {
        const neighbor = edge.source === node.id ? edge.target : edge.source;
        const block = section((isUniverse ? byWork.get(edge.workId).label + " · " : "") + "Relationship evidence · " + edge.records.length + " records");
        block.append(el("p", labelForNode(edge.source) + " → " + labelForNode(edge.target)));
        block.append(button("Go to " + labelForNode(neighbor), () => api.select(neighbor)));
        const evidence = relationEvidence(edge);
        evidence.firstElementChild.open = true;
        block.append(evidence);
        container.append(block);
      }
    }

    if (neighbors.size) {
      const block = section("Connected nodes · " + neighbors.size);
      const list = el("div", null, "neighbor-list");
      const recordCount = edges => edges.reduce((total, edge) => total + edge.weight, 0);
      const sorted = [...neighbors].sort((a,b) => recordCount(b[1]) - recordCount(a[1]) || labelForNode(a[0]).localeCompare(labelForNode(b[0]), "en"));
      for (const [neighborId, edges] of sorted) {
        const row = el("div", null, "neighbor-row");
        const visit = button(labelForNode(neighborId) + " ↗", () => api.select(neighborId));
        visit.setAttribute("aria-label", "Go to " + labelForNode(neighborId));
        row.append(visit);
        for (const edge of edges) {
          const out = edge.source === node.id;
          const relations = [...new Set(edge.records.map(r => relationLabel(r.type)))].join(", ");
          const caption = (isUniverse ? byWork.get(edge.workId).label + " · " : "") + (out ? "Outgoing" : "Incoming") + " · " + edge.weight + " records";
          const source = button(caption, () => api.openEdge(edge));
          source.title = labelForNode(edge.source) + " → " + labelForNode(edge.target) + " · " + relations;
          source.setAttribute("aria-label", "View evidence · " + source.title);
          row.append(source);
        }
        list.append(row);
      }
      block.append(list);
      container.append(block);
    }
    const remainingMentions = mentions.filter(m=>!displayed.has(m));
    if (remainingMentions.length) {
      const block = section((api.edge ? "Appearances" : "Other appearances") + " · " + remainingMentions.length + " records");
      for (const workId of node.workIds) {
        const rows = remainingMentions.filter(m=>m.chapter.workId===workId);
        if (!rows.length) continue;
        if (isUniverse) block.append(el("h4",byWork.get(workId).label,"work-evidence"));
        for (const mention of rows) {
          const evidence = disclosure(citation(mention) + " · " + mention.name,"evidence-record");
          evidence.append(sourceBlock(mention)); block.append(evidence);
        }
      }
      container.append(block);
    }
    for (const workId of node.workIds) {
      const work=byWork.get(workId);
      const link=el("a",(isUniverse ? work.label + " · " : "") + "English edition ↗");
      link.href=work.url; link.target="_blank"; link.rel="noopener";
      const p=el("p"); p.append(link); container.append(p);
    }
  }

  function mountSources(container) {
    const chapters = currentChapters(), passage = currentPassage();
    const methods = section("Ember extraction records");
    methods.append(el("p","Each batch covers a specific range of paragraphs. Select a node to compare its quotations with the source text."));
    const withheld = chapters.reduce((sum, ch) => sum + (ch.withheld_relations || 0), 0);
    if (withheld && !passage) methods.append(el("p", "This selection has " + withheld + " relations withheld pending verification of the quotations."));
    const reviewed = chapters.flatMap(ch => (ch.evidence_review || []).map(r => ({...r, chapter:ch})))
      .filter(r => !passage || (r.paragraph_id >= passage.range[0] && r.paragraph_id <= passage.range[1]));
    if (reviewed.length) {
      const summary = disclosure("Relations excluded after checking the text · " + reviewed.length + " records");
      for (const r of reviewed) summary.append(el("p", citation(r) + " · " + r.reason));
      methods.append(summary);
    }
    if (chapters.some(ch=>ch.workId === "cesar")) methods.append(el("p", "Relationships and their direction were extracted by Ember. Expand a paragraph to check the wording. Names were matched using the source and its context."));
    const select = el("select");
    select.id = "book-request";
    const label = el("label", "Inspect batch");
    label.htmlFor = select.id;
    const prompts = [];
    for (const chapter of chapters) {
      for (const [index, batch] of chapter.batches.entries()) {
        if (passage && (batch.range[1] < passage.range[0] || batch.range[0] > passage.range[1])) continue;
        select.append(option(String(prompts.length), (isUniverse ? byWork.get(chapter.workId).label + " · " : "") + chapter.chapter + " · Batch " + (index + 1) + " · " + batch.range.join("–")));
        prompts.push({chapter, batch});
      }
    }
    const prompt = el("pre");
    prompt.lang = "en";
    function drawPrompt() {
      const {chapter, batch} = prompts[Number(select.value)];
      const lines = Object.entries(chapter.source);
      const [lo, hi] = batch.range;
      const join = entries => entries.map(([id, text]) => id + " " + text).join("\n");
      const context = batch.context ? batch.context.map(id => [id, chapter.source[id]]) : lines.filter(([id]) => id < lo);
      const heading = batch.instruction.replace(/第([一二])部 · 第(\d+)章/g, (_, part, chapter) =>
        "Part " + (part === "一" ? 1 : 2) + ", chapter " + chapter);
      prompt.textContent = heading + "\nEARLIER CONTEXT\n" + join(context)
        + "\nTARGET\n" + join(lines.filter(([id]) => Number(id.slice(1)) >= Number(lo.slice(1)) && Number(id.slice(1)) <= Number(hi.slice(1))));
    }
    const details = disclosure(active === "cesar" || isUniverse ? "Extraction prompt (chapter headings in English)" : "Extraction prompt");
    details.append(prompt);
    select.addEventListener("change", drawPrompt);
    methods.append(label, select, details);
    container.replaceChildren();
    for(const work of activeWorks()) {
      const source = el("a",work.english + " · Project Gutenberg ↗");
      source.href=work.url; source.rel="noopener"; source.target="_blank";
      const row=el("p"); row.append(source); container.append(row);
      const mirrorUrl=work.chapters[0].source_mirror;
      if(mirrorUrl){
        const mirror=el("a","Source edition (GITenberg) ↗");
        mirror.href=mirrorUrl; mirror.rel="noopener"; mirror.target="_blank";
        row.append(el("br"),mirror);
      }
    }
    container.append(methods);
    drawPrompt();
  }

  const requested = params.get("person");
  const initialNode = graph.nodes.find(n=>n.id===requested) || graph.nodes.find(n=>n.localId===requested);
  document.body.dataset.work = isUniverse ? "all" : entryWork;
  window.atlasData = {
    types, works, isUniverse, activeWork:()=>active, chooseWork, full, current:()=>graph, scopeLabel, scopeNumbers,
    mountControls, mountSources, renderDetail, resetFilters, initialSelection:initialNode?.id,
    costScope(row, workId = active) {
      if (active === "all") return byWork.has(workId);
      if (active !== workId) return false;
      const passage = currentPassage();
      if (passage) return row.chapter === passage.chapter && (row.section_id === passage.key ||
        (Array.isArray(row.target) && row.target[0] === passage.range[0] && row.target[row.target.length - 1] === passage.range[1]));
      return scopeNumbers().includes(row.chapter);
    },
    onSelect(id) {
      const url = new URL(location.href);
      if (id) url.searchParams.set("person", id);
      else url.searchParams.delete("person");
      history.replaceState(history.state, "", url);
    }
  };
}
