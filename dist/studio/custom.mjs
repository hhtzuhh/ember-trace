import {$,make,countLabel,read,prepareUniverse,listUniverses,universeLink} from './storage.mjs';

// Earlier versions saved localized receipt messages in the same browser database.
function receiptStatus(status) {
  const previous = {
    '完成': 'Complete',
    '已送出，待回報': 'Pending response',
    '服務無法完成本批掃描。': 'The service could not scan this batch.',
    '連線未取得完整回覆，用量待確認。': 'The connection ended early. Usage is unknown.',
    'Meta 未接受此 API key。': 'Meta did not accept this API key.',
    'Meta 暫時限流。': 'Meta is rate-limiting requests.',
    '已記錄本次用量。模型結果未能解析，可重試此批。': 'The response could not be read. Retry the batch.',
    '請使用 POST。': 'Use POST for scan requests.',
    '無法接受其他來源的請求。': 'Send scan requests from this site.',
    '請輸入本次使用的 Meta API key。': 'Enter your Meta API key for this scan.',
    '批次太大。': 'This batch is too large.',
    '批次無效，請重新預覽。': 'Invalid batch. Preview the chapters again.'
  };
  return previous[status] ?? status.replace(/^Meta 回覆錯誤 (\d+)。$/, 'Meta returned HTTP $1.');
}

const colors=['#b5a1ec','#e4b86e','#88cebf','#f29c97','#86b9eb','#c3cf83','#db99cc','#86cfdd','#d7a38a','#a3a9ea','#e2c894','#87c9a5'];

function graphFrom(chapters,cache){
  const nodes=new Map(),edges=new Map();
  for(const chapter of chapters){
    for(const [index,task] of chapter.tasks.entries()){
      for(const row of cache.get(task.hash)?.rows||[]){
        for(const id of [row.actor,row.target]){
          if(!nodes.has(id))nodes.set(id,{id,label:id,type:'Character',workIds:[],workColors:[],workLabels:[],count:0,color:chapter.color});
          const node=nodes.get(id);
          if(node.workIds.at(-1)!==chapter.id){
            node.workIds.push(chapter.id);node.workColors.push(chapter.color);node.workLabels.push(chapter.title);
          }
          node.count++;
        }
        const id=JSON.stringify([chapter.id,row.actor,row.target]);
        if(!edges.has(id))edges.set(id,{id,source:row.actor,target:row.target,workId:chapter.id,color:chapter.color,records:[],weight:0});
        const edge=edges.get(id);
        edge.weight++;
        edge.records.push({row,chapter,batch:index+1,span:task.spans.find(s=>s.id===row.paragraph_id)});
      }
    }
  }
  return {nodes:[...nodes.values()],edges:[...edges.values()]};
}

function button(text,onClick){
  const b=make('button',text);b.type='button';b.onclick=onClick;return b;
}

export async function loadCustomUniverse(){
  const list=await listUniverses();
  const requested=new URLSearchParams(location.search).get('universe');
  const previous=sessionStorage.getItem('lastCustomUniverse');
  const chosen=list.find(u=>u.id===requested)||list.find(u=>u.id===previous)||list[0];
  const title=document.querySelector('.worktitle h1');
  const picker=make('select');picker.id='project';picker.setAttribute('aria-label','Choose a custom universe');
  picker.replaceChildren(...list.map(u=>new Option(u.label,u.id)));
  $('collectionBooks').replaceWith(picker);
  $('customLink').setAttribute('aria-current','page');
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  if(!chosen){
    document.title='Custom universes · Ember Atlas';title.textContent='Custom universes';
    picker.hidden=true;$('universe').hidden=true;document.querySelector('footer').hidden=true;
    document.querySelector('.searchbox').hidden=true;document.querySelector('.readertools').hidden=true;
    const empty=make('p','No saved universes in this browser. '),link=make('a','Scan a text');
    empty.id='emptyLibrary';link.href='/library.html';link.className='report-link';empty.append(link);title.parentElement.after(empty);
    return null;
  }
  picker.value=chosen.id;picker.onchange=()=>location.assign(universeLink('custom',picker.value));
  if(requested&&!list.some(u=>u.id===requested)){
    $('notice').hidden=false;$('notice').textContent='The requested universe is unavailable in this browser. Showing '+chosen.label+'.';
  }
  await prepareUniverse(chosen.id);
  const [book,hits,receipts]=await Promise.all([read('books',chosen.id),read('cache',chosen.id,true),read('receipts',chosen.id,true)]);
  title.textContent=book.title;document.title=book.title+' · Ember Atlas';
  const url=new URL(location.href);url.searchParams.set('universe',book.id);history.replaceState(null,'',url);
  sessionStorage.setItem('lastCustomUniverse',book.id);
  const add=make('a','Add text');add.id='addText';add.className='report-link';add.href=universeLink('library',book.id);picker.after(add);
  $('workSection').querySelector('h3').textContent='Chapters';
  $('workFilters').setAttribute('aria-label','Filter by chapter');
  $('chapterTitle').textContent='Select chapters';$('workEntries').hidden=true;
  const intro=$('sourceDialog').querySelector('.dialog-body');
  intro.querySelector('.report-link').parentElement.remove();
  intro.querySelector('p').textContent='Colors represent chapters. A multicolor ring marks a character who appears in more than one chapter. Select a connection to inspect its source.';
  const cache=new Map(hits.map(r=>[r.hash,r]));
  const chapters=book.chapters.map((c,i)=>({...c,label:c.title,color:colors[i%colors.length]}));
  const allIds=chapters.map(c=>c.id),full=graphFrom(chapters,cache);
  let shown=new Set(allIds),current=full,refresh,controls,lens='all',focused;
  function setScope(ids){
    shown=new Set(ids);
    const edges=full.edges.filter(e=>shown.has(e.workId));
    current={edges,nodes:full.nodes.filter(n=>n.workIds.some(id=>shown.has(id)))};
    drawControls();refresh();
  }
  function drawControls(){
    const grid=make('div');grid.className='chapter-grid';
    for(const c of chapters){
      const input=button(c.title,()=>{
        const next=new Set(shown);if(next.has(c.id))next.delete(c.id);else next.add(c.id);setScope(next);
      });
      input.setAttribute('aria-pressed',String(shown.has(c.id)));grid.append(input);
    }
    controls.replaceChildren(button('Select all',()=>setScope(allIds)),grid);
  }
  function relevant(row,id){
    if(lens==='all')return true;
    if(lens==='intent')return row.actor===id&&row.mode==='intention';
    return row.target===id&&row.mode==='action'&&row.effect===(lens==='help'?'enables':'constrains');
  }
  const incident=(id,edges)=>edges.filter(e=>(e.source===id||e.target===id)&&e.records.some(r=>relevant(r.row,id)));
  function renderDetail(container,node,api){
    const select=make('select');select.setAttribute('aria-label','Relationship lens');
    for(const [value,label] of [['all','All interactions'],['help','Who helped this character?'],['block','Who hindered this character?'],['intent','Expressed intentions']])select.add(new Option(label,value));
    select.value=lens;select.onchange=()=>{lens=select.value;api.refresh();};container.append(select);
    const match=api.edge;
    if(match){
      const section=make('section');section.className='detail-section';
      section.append(make('h3','Relationship evidence'),make('p',match.source+' → '+match.target));
      for(const {row,chapter,span,batch} of match.records.filter(r=>relevant(r.row,node.id))){
        const record=make('details');record.className='evidence-record';record.open=!section.querySelector('details');
        const source=make('details');source.append(make('summary','Full paragraph'),make('p',span?chapter.body.slice(span.start,span.end):row.quote));
        record.append(make('summary',chapter.title+' · '+row.paragraph_id),make('p',row.action),make('blockquote',row.quote),source,make('small','Extraction batch '+batch));
        section.append(record);
      }
      container.append(section);
    }
    const related=incident(node.id,api.visibleEdges),section=make('section');section.className='detail-section';
    section.append(make('h3','Connected nodes'));
    for(const e of related){
      const peer=e.source===node.id?e.target:e.source;
      const row=make('div');row.className='neighbor-row';
      row.append(button(peer+' ↗',()=>api.select(peer)),button(e.records[0].chapter.title+' · '+(e.source===node.id?'Outgoing':'Incoming'),()=>api.openEdge(e)));section.append(row);
    }
    if(!related.length)section.append(make('p','No interactions match this view.'));
    container.append(section);
  }
  return {
    navId:'customLink',groupName:'chapters',works:chapters,isUniverse:true,
    types:[{id:'Character',label:'Character',color:colors[0]}],full,current:()=>current,
    activeWork:()=>shown.size===1?[...shown][0]:shown.size===chapters.length?'all':'selection',
    chooseWork:id=>setScope(id==='all'?allIds:[id]),scopeNumbers:()=>[...shown],
    scopeLabel:()=>shown.size===chapters.length?'All '+countLabel(chapters.length,'chapter'):countLabel(shown.size,'chapter')+' selected',
    mountControls(el,changed){controls=el;refresh=changed;drawControls();},
    resetFilters:()=>setScope(allIds),renderDetail,
    onSelect(id){if(id!==focused)lens='all';focused=id;},
    relatedIds:(id,edges)=>incident(id,edges).map(e=>e.source===id?e.target:e.source),
    relatedEdgeIds:(id,edges)=>incident(id,edges).map(e=>e.id),
    mountSources(el){
      const visible=chapters.filter(c=>shown.has(c.id)), tasks=visible.flatMap(c=>c.tasks);
      el.append(make('h3',book.title),make('p',countLabel(visible.length,'chapter')+' · '+tasks.filter(t=>cache.has(t.hash)).length+' of '+tasks.length+' batches scanned'));
    },
    usageReport:{pricing:'Recorded Meta usage'},
    usageRows:()=>receipts.filter(r=>r.locations.some(l=>shown.has(l.chapter))).sort((a,b)=>b.sentAt.localeCompare(a.sentAt)).map(r=>{
      const locations=r.locations.filter(l=>shown.has(l.chapter));
      return {chapter:locations.map(l=>l.title+' · Batch '+l.batch).join(', '),workTitle:book.title,target:locations[0].paragraphs,
        phase:'Extraction',input:r.usage?.input_tokens,output:r.usage?.output_tokens,usd:r.cost,status:receiptStatus(r.status),
        validation:r.excluded,elapsed_seconds:r.receivedAt?(Date.parse(r.receivedAt)-Date.parse(r.sentAt))/1000:null,
        sent_at:r.sentAt,received_at:r.receivedAt};
    })
  };
}
