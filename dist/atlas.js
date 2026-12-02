'use strict';
const ui = (en, zh) => document.documentElement.lang === 'en' ? en : zh;
(async () => {
  if (window.atlasBookReady) await window.atlasBookReady;
  const data = window.atlasData;
  if (!data) return;
  const $ = id => document.getElementById(id);
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const icons = {
    book:'M3 4.5c3-1 6-.5 9 1.5 2.5-2 6-2.5 9-1.5v14c-3-1-6-.5-9 1.5-3-2-6-2.5-9-1.5z M12 6v14',
    chevron:'m7 10 5 5 5-5',search:'M16 16l5 5 M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
    layers:'m2 8 10-5 10 5-10 5z M3 12l9 4.5 9-4.5 M3 16.5l9 4.5 9-4.5',
    collapse:'M3 4h18v16H3z M9 4v16 m7-12-4 4 4 4',label:'M3 6V4h18v2 M12 4v16 M8 20h8',
    connections:'m6 17 5-10 7 8 M6 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M14 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M22 17a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
    arrow:'M4 12h16 m-6-6 6 6-6 6',fit:'M8 3H3v5 M16 3h5v5 M3 16v5h5 M16 21h5v-5',
    orbit:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M6 15c-6 4-8 1-1-5 M18 9c7-4 8-1 1 5-4 3-9 5-14 6',
    hand:'M8 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5c0 4-2 7-6 7h-2c-2 0-3-1-5-3l-4-6c-1-2 1-3 3-1l2 2z',
    minus:'M5 12h14',plus:'M5 12h14 M12 5v14',x:'m6 6 12 12 M18 6 6 18',
    inspect:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v6 M12 7v.5'
  };
  for (const el of document.querySelectorAll('[data-icon]')) {
    el.setAttribute('aria-hidden','true');
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>';
  }
  const dot = color => {
    const point = make('i',null,'dot');
    point.style.setProperty('--dot',color);
    return point;
  };
  const works = new Map((data.works || []).map(work => [work.id,work]));
  const isUniverse = Boolean(data.isUniverse);
  const groupName = data.groupName || 'works';
  const activeWork = () => data.activeWork?.() || document.body.dataset.work;
  const memberships = new Map(isUniverse ? data.full.nodes.map(n => [n.id,n.workIds]) : []);
  const hasRecurring = [...memberships.values()].some(ids=>ids.length>1);
  const workButtons = new Map();
  let expandShared = false;
  let bridgesOnly = hasRecurring && new URLSearchParams(location.search).get('bridges') === '1';
  function membershipColors(ids) {
    return ids.map(id => works.get(id)?.color).filter(Boolean);
  }
  function membershipDot(colors) {
    const point = dot(colors[0]);
    if (colors.length > 1) {
      const stops = colors.map((c,i) => c+' '+(100*i/colors.length)+'% '+(100*(i+1)/colors.length)+'%');
      point.style.background = 'conic-gradient('+stops.join(',')+')';
    }
    return point;
  }
  function nodeDot(node) {
    if (!isUniverse) return dot(node.color);
    if (activeWork() !== 'all') return dot(works.get(activeWork())?.color);
    return membershipDot(membershipColors(memberships.get(node.id) || []));
  }
  if ($('collectionBooks')) {
    $('collectionBooks').onclick = () => $('chapterDialog').showModal();
    for (const [id,name] of [['all',ui("Universe", '全部宇宙')], ...[...works.values()].map(w => [w.id,w.label])]) {
      const a = make('a',name);
      a.href = 'index.html?work='+encodeURIComponent(id);
      if ((isUniverse ? 'all' : activeWork())===id) a.setAttribute('aria-current','page');
      $('workEntries').append(a);
    }
    const title = isUniverse ? ui("The Human Comedy", '人間喜劇・全部宇宙') : works.get(activeWork())?.label;
    if (title) {
      document.title = isUniverse ? "The Human Comedy Explorer" : title + ui(" · The Human Comedy Explorer", " · 文學星圖");
      document.querySelector('.worktitle h1').textContent = title;
    }
  }
  if (isUniverse) {
    document.querySelector('.books [aria-current]')?.removeAttribute('aria-current');
    $(data.navId || 'universeLink').setAttribute('aria-current','page');
    $('workSection').hidden = false;
    $('readingSection').hidden = true;
    if(hasRecurring)$('indexHeading').textContent = ui("Recurring characters", '跨書人物');
    $('bridgeOnly').closest('label').hidden=!hasRecurring;
    $('indexCaption').textContent = ui("Select to read evidence", '點選查看原文');
    $('workTotal').textContent = works.size+' '+groupName;
    $('bridgeOnly').checked = bridgesOnly;
    $('bridgeOnly').onchange = () => {
      setBridgeFilter($('bridgeOnly').checked);
      updateScope();
    };
    const counts = new Map([...works.keys()].map(id => [id,
      data.full.nodes.filter(node => node.workIds.includes(id)).length]));
    for (const work of [{id:'all',label:'All '+groupName}, ...works.values()]) {
      const row = make('div',null,'work-filter-row');
      const button = make('button',null,'work-filter');
      button.dataset.workFilter = work.id;
      const colors = work.id === 'all' ? membershipColors([...works.keys()]) : [work.color];
      button.append(membershipDot(colors),make('span',work.label),
        make('small',work.id==='all' ? data.full.nodes.length : counts.get(work.id)));
      button.onclick = () => { data.chooseWork(work.id); if (mobile.matches) togglePanel(false); };
      row.append(button);
      if (work.id !== 'all' && !data.groupName) {
        const link = make('a','↗','book-entry');
        link.href = 'index.html?work='+encodeURIComponent(work.id);
        link.title = ui("Explore ", '進入《')+work.label+ui(" on its own", '》單書宇宙');
        link.setAttribute('aria-label',link.title);
        row.append(link);
      }
      $('workFilters').append(row);
      workButtons.set(work.id,button);
    }
  }
  const mobile = matchMedia('(max-width:760px)');
  function togglePanel(open) {
    $('layers').hidden = !open;
    $('showLayers').hidden = open;
    $('showLayers').setAttribute('aria-expanded',String(open));
  }
  togglePanel(!mobile.matches);
  mobile.addEventListener('change', e => togglePanel(!e.matches));
  $('hideLayers').onclick = () => { togglePanel(false); $('showLayers').focus(); };
  $('showLayers').onclick = () => { togglePanel(true); $('hideLayers').focus(); };

  const types = new Map(data.types.map(t => [t.id,t]));
  const enabled = new Set(types.keys());
  const search = $('search'), results = $('matches');
  const typeControls = new Map();
  for (const type of data.types) {
    const row = make('label',null,'type-row');
    const checkbox = make('input'), count = make('small');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.onchange = () => {
      if (checkbox.checked) enabled.add(type.id);
      else enabled.delete(type.id);
      updateScope();
    };
    row.append(checkbox,dot(type.color),make('span',type.label),count);
    $('types').append(row);
    typeControls.set(type.id,{checkbox,count});
  }
  let visibleNodes = [], visibleEdges = [], ranked = [], degree = new Map(), matches = [], activeResult = -1;
  let selectedId = data.initialSelection || null, edge = null;
  let edgeWeights = new Map();
  const scene = createAtlasSpace({host:$('scene'), onSelect:select, onEdge:openEdge});
  scene.setGraph(data.full.nodes.map(node=>({...node,type:types.get(node.type).label})),data.full.edges, {universe:isUniverse});
  const motionToggle = $('motionToggle');
  if (isUniverse && motionToggle) {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    $('motionSetting').hidden = false;
    motionToggle.checked = !preference.matches;
    motionToggle.onchange = paintScene;
    preference.addEventListener('change', () => {
      motionToggle.checked = !preference.matches;
      paintScene();
    });
  }
  function paintScene() {
    scene.setView({
      workPalette:isUniverse, activeWorkColor:isUniverse ? works.get(activeWork())?.color || null : null,
      visibleIds:visibleNodes.map(n => n.id), visibleEdgeIds:visibleEdges.map(e => e.id),
      selectedId, edgeWeights, matchIds:search.value.trim() ? matches.map(n => n.id) : [],
      relatedIds:selectedId ? data.relatedIds?.(selectedId,visibleEdges) : null,
      relatedEdgeIds:selectedId ? data.relatedEdgeIds?.(selectedId,visibleEdges) : null,
      animate:isUniverse && motionToggle?.checked, labels:$('labelToggle').checked, edges:$('edgeToggle').checked
    });
  }
  function renderSelection() {
    const node = visibleNodes.find(n => n.id === selectedId);
    $('detailsPanel').hidden = !node;
    $('viewName').textContent = node ? ui("Selected node", '節點視圖') : bridgesOnly ? ui("Recurring characters and neighbors", '跨書人物與鄰居') : ui("Overview", '全景視圖');
    $('evidence').replaceChildren();
    if (node) {
      const tag = make('span',null,'node-type');
      tag.append(nodeDot(node),types.get(node.type).label);
      const connections = visibleEdges.filter(e => e.source === node.id || e.target === node.id);
      const recordCount = connections.reduce((sum,e) => sum + e.weight,0);
      $('detailHead').replaceChildren(tag,make('h2',node.label),make('p',degree.get(node.id)+ui(" neighbors \u00b7 ", ' 個相連對象 · ')+recordCount+ui(" relationship records", ' 筆關係紀錄')));
      if (isUniverse) {
        const badges = make('div',null,'work-tags');
        for (const id of memberships.get(node.id) || []) {
          const work = works.get(id), badge = make('span');
          if (work) { badge.append(dot(work.color),work.label); badges.append(badge); }
        }
        $('detailHead').append(badges);
      }
      data.renderDetail($('evidence'),node,{visibleNodes,visibleEdges,select,openEdge,edge,refresh:refreshSelection});
    }
    paintScene();
  }
  function refreshSelection() { edge = null; renderSelection(); }
  function select(id, chosenEdge = null) {
    if (id != null && !visibleNodes.some(n => n.id === id)) return;
    const changed = selectedId !== id;
    selectedId = id;
    edge = chosenEdge;
    data.onSelect?.(id);
    search.value = '';
    closeSearch();
    setMenu(false);
    if (matchMedia('(max-width:1080px)').matches && id) togglePanel(false);
    renderSelection();
    $('detailScroll').scrollTop = 0;
    if (id && (changed || !chosenEdge)) requestAnimationFrame(() => { if (id===selectedId) scene.focus(id); });
  }
  function openEdge(clicked) {
    const match = visibleEdges.find(e => e.id === clicked.id);
    if (!match) return;
    select(selectedId === match.target ? match.target : match.source, match);
  }
  function setBridgeFilter(value) {
    bridgesOnly = value;
    $('bridgeOnly').checked = value;
    const url = new URL(location.href);
    if (value) url.searchParams.set('bridges','1');
    else url.searchParams.delete('bridges');
    history.replaceState(history.state,'',url);
  }
  function updateScope() {
    const graph = data.current();
    visibleNodes = graph.nodes.filter(n => enabled.has(n.type));
    const ids = new Set(visibleNodes.map(n => n.id));
    visibleEdges = graph.edges.filter(e => ids.has(e.source) && ids.has(e.target));
    if (bridgesOnly) {
      const shared = new Set(visibleNodes.filter(n => memberships.get(n.id)?.length>1).map(n=>n.id));
      visibleEdges = visibleEdges.filter(e => shared.has(e.source) || shared.has(e.target));
      const included = new Set(shared);
      for (const e of visibleEdges) { included.add(e.source); included.add(e.target); }
      visibleNodes = visibleNodes.filter(n => included.has(n.id));
    }
    edgeWeights = new Map(visibleEdges.map(e => [e.id,e.weight]));
    const neighbors = new Map(visibleNodes.map(n => [n.id,new Set()]));
    for (const e of visibleEdges) {
      neighbors.get(e.source).add(e.target);
      neighbors.get(e.target).add(e.source);
    }
    degree = new Map([...neighbors].map(([id,links]) => [id,links.size]));
    ranked = [...visibleNodes].sort((a,b) => degree.get(b.id)-degree.get(a.id) || b.count-a.count || a.label.localeCompare(b.label,document.documentElement.lang));
    if (selectedId && !degree.has(selectedId)) { selectedId=null; data.onSelect?.(null); }
    edge = edge ? visibleEdges.find(e => e.id===edge.id) || null : null;
    $('nodeCount').textContent = visibleNodes.length.toLocaleString();
    $('edgeCount').textContent = visibleEdges.length.toLocaleString();
    $('recordCount').textContent = visibleEdges.reduce((sum,e) => sum+e.weight,0).toLocaleString();
    $('scopeLabel').textContent = data.scopeLabel();
    if (isUniverse) {
      const work = works.get(activeWork());
      $('readingSection').hidden = !work && !data.groupName;
      for (const [id,b] of workButtons) b.setAttribute('aria-pressed',String(activeWork()===id));
      const key = $('sceneKey');
      key.replaceChildren();
      for (const w of work ? [work] : [...works.values()].slice(0,3)) {
        const label = make('span',null,'work-key');
        label.append(dot(w.color),w.label);
        key.append(label);
      }
      if (!work) {
        if (works.size>3) key.append(make('span',ui("See ", '其餘 ')+(works.size-3)+' more in '+groupName));
        const label = make('span',null,'work-key');
        label.append(membershipDot(membershipColors([...works.keys()])), ui("Multicolor ring \u00b7 recurring character", '多色環 · 跨書人物'));
        if(hasRecurring)key.append(label);
      }
    }
    $('empty').hidden = !!visibleNodes.length;
    for (const [type,{checkbox,count}] of typeControls) {
      checkbox.checked = enabled.has(type);
      count.textContent = graph.nodes.filter(n => n.type === type).length;
    }
    $('indexList').replaceChildren();
    const indexed = hasRecurring ? ranked.filter(n => memberships.get(n.id)?.length > 1) : ranked;
    if (hasRecurring) {
      $('allNames').hidden = indexed.length <= 6;
      $('allNames').textContent = expandShared ? ui("Show fewer", '收合名單') : ui("All recurring characters (", '全部跨書人物（')+indexed.length+ui(')', '）');
    }
    for (const n of indexed.slice(0,hasRecurring ? (expandShared ? indexed.length : 6) : 4)) {
      const b = make('button',null,'index-person');
      b.append(nodeDot(n),make('span',n.label),make('small',isUniverse ? memberships.get(n.id).length+' '+groupName : degree.get(n.id)));
      b.onclick = () => select(n.id);
      $('indexList').append(b);
    }
    findMatches();
    if (!results.hidden) showSearch();
    renderSelection();
  }
  function reset() {
    if (isUniverse) setBridgeFilter(false);
    data.types.forEach(t => enabled.add(t.id));
    search.value = '';
    closeSearch();
    if (data.resetFilters) data.resetFilters();
    else updateScope();
  }
  $('resetFilters').onclick = $('emptyReset').onclick = reset;
  $('labelToggle').onchange = $('edgeToggle').onchange = paintScene;
  $('zoomIn').onclick = () => scene.zoomBy(.8);
  $('zoomOut').onclick = () => scene.zoomBy(1.25);
  $('fit').onclick = () => scene.fit();
  $('pan').onclick = () => {
    const active = $('pan').getAttribute('aria-pressed') === 'false';
    $('pan').setAttribute('aria-pressed',String(active));
    scene.setPan(active);
  };
  $('clear').onclick = () => { select(null); $('scene').querySelector('canvas')?.focus({preventScroll:true}); };

  function findMatches() {
    const q = search.value.trim().toLocaleLowerCase();
    matches = q ? ranked.filter(n => [n.label,n.id,...(n.aliases||[])].some(text => text.toLocaleLowerCase().includes(q))) : ranked;
  }
  function closeSearch() {
    results.hidden = true;
    search.setAttribute('aria-expanded','false');
    search.removeAttribute('aria-activedescendant');
    activeResult = -1;
  }
  function showSearch() {
    findMatches();
    results.replaceChildren();
    activeResult = -1;
    search.removeAttribute('aria-activedescendant');
    results.hidden = false;
    search.setAttribute('aria-expanded','true');
    if (!matches.length) results.append(make('p',ui("No matching nodes in this selection.", '目前範圍內找不到符合的節點。')));
    for (const [index,n] of matches.entries()) {
      const b = make('button');
      b.id = 'result-'+index;
      b.tabIndex = -1;
      b.setAttribute('role','option');
      b.setAttribute('aria-selected','false');
      b.append(nodeDot(n),make('span',n.label),make('small',isUniverse && memberships.get(n.id)?.length > 1
        ? ui("Recurring character \u00b7 ", '跨書人物 · ')+memberships.get(n.id).length+' '+groupName : types.get(n.type).label+' · '+degree.get(n.id)+ui(" neighbors", ' 個相連對象')));
      b.onclick = () => pickResult(n);
      results.append(b);
    }
  }
  function pickResult(node) {
    select(node.id);
    const title = $('detailHead').querySelector('h2');
    title.tabIndex = -1;
    title.focus({preventScroll:true});
  }
  search.onfocus = search.onclick = showSearch;
  search.oninput = () => { showSearch(); paintScene(); };
  search.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { closeSearch(); e.stopPropagation(); }
    if (['ArrowDown','ArrowUp'].includes(e.key) && matches.length) {
      e.preventDefault();
      if (results.hidden) showSearch();
      const prior = activeResult;
      activeResult = Math.min(matches.length-1,Math.max(0,activeResult+(e.key==='ArrowDown'?1:-1)));
      results.children[prior]?.setAttribute('aria-selected','false');
      const target = results.children[activeResult];
      target.setAttribute('aria-selected','true');
      search.setAttribute('aria-activedescendant',target.id);
      target.scrollIntoView({block:'nearest'});
    }
    if (e.key==='Enter' && !results.hidden && matches.length) { e.preventDefault(); pickResult(matches[Math.max(0,activeResult)]); }
  };
  $('allNames').onclick = () => {
    if (hasRecurring) { expandShared=!expandShared; updateScope(); return; }
    if (mobile.matches) togglePanel(false);
    search.focus(); showSearch();
  };
  document.addEventListener('click',e => {
    if (!e.target.closest('.searchbox,#allNames')) closeSearch();
    if (!e.target.closest('.readertools')) setMenu(false);
  });
  document.addEventListener('focusin',e => { if (!e.target.closest('.searchbox')) closeSearch(); });
  document.addEventListener('keydown',e => {
    if (document.querySelector('dialog[open]') || e.isComposing) return;
    if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
    if (e.key === 'Escape') {
      if (!$('resourceMenu').hidden) setMenu(false);
      else if (selectedId) $('clear').click();
      else if (mobile.matches) togglePanel(false);
    }
  });
  data.mountControls($('chapterControls'),updateScope);
  $('chapterBtn').onclick = () => $('chapterDialog').showModal();
  function setMenu(open) {
    $('resourceMenu').hidden = !open;
    $('resources').setAttribute('aria-expanded',String(open));
  }
  $('resources').onclick = () => setMenu($('resourceMenu').hidden);
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click',e => {
    if (e.target === d && !(e.offsetX>=0 && e.offsetY>=0 && e.offsetX<d.clientWidth && e.offsetY<d.clientHeight)) d.close();
  }));
  let costsPromise;
  function exportUsage(rows, pricing, scope) {
    const fields = ['book','scope','chapter','phase','passage','target','sent_at_utc','received_at_utc',
      'elapsed_seconds','input_tokens','output_tokens','estimated_cost_usd','status','validation','pricing'];
    const records = rows.map(row => [
      row.workTitle, scope, row.chapter, row.phase, row.passage,
      [].concat(row.target ?? []).join('–'), row.sent_at, row.received_at, row.elapsed_seconds,
      row.input, row.output, row.usd, row.status, row.validation, pricing
    ]);
    const csv = [fields,...records].map(record => record.map(value =>
      '"' + String(value ?? '').replaceAll('"','""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF',csv,'\r\n'],{type:'text/csv;charset=utf-8'}));
    const link = make('a');
    link.href = url;
    link.download = document.body.dataset.work+'-scan-usage.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  async function showSources() {
    setMenu(false);
    $('sourceContent').replaceChildren();
    data.mountSources($('sourceContent'));
    $('sourceDialog').showModal();
    const chapterNumbers = new Set(data.scopeNumbers());
    const scope = data.scopeLabel();
    const container = $('costs');
    container.replaceChildren();
    try {
      costsPromise ||= data.usageReport || fetch('reader-costs.json').then(r => { if (!r.ok) throw Error(); return r.json(); });
      const report = await costsPromise;
      const workIds = isUniverse && activeWork()==='all' ? [...works.keys()] : [activeWork()];
      const rows = data.usageRows ? data.usageRows() : workIds.flatMap(id => (report[id] || [])
        .filter(row => data.costScope ? data.costScope(row,id) : chapterNumbers.has(row.chapter))
        .map(row => ({...row,workTitle:works.get(id)?.label || document.querySelector('h1').textContent})));
      const sum = key => rows.reduce((total,row) => total+(row[key]??0),0);
      const section = make('section',null,'cost-report');
      const summary = make('details');
      const table = make('table'), header = table.createTHead().insertRow();
      for (const title of [ui("Chapter \u00b7 batch / paragraphs", '章・批次／段落'),ui("Input tokens", '輸入 token'),ui("Output tokens", '輸出 token'),ui("Seconds", '耗時（秒）'),ui("Est. USD", '估算 USD')]) header.append(make('th',title));
      if(data.usageRows)header.append(make('th','Status'));
      const tbody = table.createTBody();
      for (const row of rows) {
        const tr = tbody.insertRow();
        const range = [isUniverse && workIds.length>1 ? row.workTitle : '',row.chapter,[].concat(row.target ?? []).join('–')].filter(Boolean).join(' · ');
        for (const value of [range,row.input,row.output,row.elapsed_seconds?.toFixed(3),row.usd?.toFixed(6)]) {
          tr.insertCell().textContent=value ?? ui("Unknown", '未知');
        }
        if(data.usageRows)tr.insertCell().textContent=row.status;
      }
      summary.append(make('summary',ui("Request details \u00b7 ", '逐筆用量 · ')+rows.length+ui(" requests", ' 筆')),table);
      const timed = rows.filter(row => Number.isFinite(row.elapsed_seconds)).length;
      const usage = sum('input').toLocaleString()+ui(" input tokens \u00b7 ", ' 輸入 token · ')+sum('output').toLocaleString()+ui(" output tokens \u00b7 Estimated US$", ' 輸出 token · 已知估算 US$')+sum('usd').toFixed(6);
      section.append(make('h3',ui("Usage for this selection", '本範圍抽取用量')),make('p',usage));
      const unknown=rows.filter(row=>row.usd==null).length;
      if (unknown) section.append(make('p','Cost unavailable for '+unknown+(unknown===1?' request.':' requests.')));
      if (timed) section.append(make('p',ui("Combined request time: ", '逐次請求耗時加總 ')+sum('elapsed_seconds').toFixed(3)+ui(" seconds (", ' 秒（')+timed+ui(" timed requests)", ' 筆有計時）')));
      section.append(
        make('small',report.pricing+ui(" \u00b7 chapter extraction batches only", ' · 僅計章節抽取批次')),summary);
      if (rows.length) {
        const download = make('button',ui("Download selection as CSV", '下載本範圍 CSV'));
        download.onclick = () => exportUsage(rows,report.pricing,scope);
        section.append(download);
      }
      container.replaceChildren(section);
    } catch { costsPromise=null; container.textContent=ui("Scan costs are temporarily unavailable.", '掃描成本資料暫時無法載入。'); }
  }
  $('method').onclick = $('sources').onclick = showSources;
  if (selectedId && matchMedia('(max-width:1080px)').matches) togglePanel(false);
  updateScope();
  if (location.hash === '#sources') showSources();
  if (selectedId) requestAnimationFrame(() => scene.focus(selectedId));
})().catch(error => {
  const status = document.getElementById('scopeLabel');
  if (status) status.textContent = ui("Unable to load data. Please refresh.", '資料載入失敗，請重新整理。');
  console.error(error);
});
