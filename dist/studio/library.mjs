import {MODEL,OUTPUT,RETRY_OUTPUT,sections,batches,fingerprint} from './scan.mjs';

import {$,make,countLabel,amount,notify,read,save,prepareUniverse,listUniverses,universeLink} from './storage.mjs';

let book,cache=new Map(),plan=[],busy=false,stop=false,setup=false;
const saved=()=>Boolean(book?.revision);
const busyInputs=()=>{for(const id of ['inputs','project','scan','workers','key'])$(id).disabled=busy||setup;};
async function loadBook(id=''){
  await prepareUniverse(id);
  book=id?await read('books',id):null;
  if(id&&!book)throw Error('The selected universe is unavailable in this browser.');
  book??={id:crypto.randomUUID(),title:'',collection:'',chapters:[],revision:0};
  const list=await listUniverses();
  $('project').replaceChildren(new Option('New universe',''),...list.map(b=>new Option(b.label,b.id)));
  $('project').value=saved()?book.id:'';
  $('title').value=book.title;$('collection').value=book.collection;$('key').value='';
  cache=new Map((await read('cache',book.id,true)).map(r=>[r.hash,r]));
  plan=[];
  $('review').hidden=true;$('resume').hidden=!saved();notify('');showDestination();
}
async function prepareChapter(c){
  const chunks=batches(c.body);
  const tasks=await Promise.all(chunks.map(async item=>({hash:await fingerprint(item),...item})));
  return {...c,tasks};
}
function invalidate(){plan=[];$('review').hidden=true;}
async function preview(resume){
  if(busy||setup)return;
  const title=$('title').value.trim();
  if(!title){notify('Enter a name for your universe.');$('title').focus();return;}
  const parts=resume?book.chapters:sections($('text').value);
  if(!parts.length){notify('Choose a file or paste some text.');return;}
  setup=true;busyInputs();
  try{
    const used=new Set();plan=[];
    for(const p of parts){
      const match=book.chapters.find(c=>!used.has(c.id)&&(c.id===p.id||c.body===p.body));
      if(match)used.add(match.id);
      const prepared=await prepareChapter(p);
      plan.push({...prepared,id:match?.id||crypto.randomUUID(),old:match?.id||'',selected:true});
    }
    drawPlan();$('review').hidden=false;
    notify('Review the chapter names and choose which chapters to add or update.');$('review').scrollIntoView({block:'nearest'});
  }finally{setup=false;busyInputs();}
}
function selectedTasks(){
  const unique=new Map();
  for(const c of plan.filter(c=>c.selected)){
    for(const [i,t] of c.tasks.entries()){
      if(cache.has(t.hash))continue;
      if(!unique.has(t.hash))unique.set(t.hash,{task:t,locations:[]});
      unique.get(t.hash).locations.push({chapter:c.id,title:c.title,batch:i+1,paragraphs:t.spans.map(s=>s.id)});
    }
  }
  return [...unique.values()];
}
function tally(){
  const picked=plan.filter(c=>c.selected),todo=selectedTasks(),count=picked.reduce((n,c)=>n+c.tasks.length,0);
  const upper=todo.reduce((v,{task})=>v+(task.inputBound*.1+OUTPUT*.5)/1e6,0);
  $('summary').textContent=countLabel(picked.length,'chapter')+' · '+countLabel(todo.length,'batch','batches')+' to scan';
  $('estimate').textContent=amount(upper)+' estimated maximum for one pass, allowing '+OUTPUT.toLocaleString('en-US')+' output tokens per batch. Batches reused: '+(count-todo.length)+'. A truncated response can retry with up to '+RETRY_OUTPUT.toLocaleString('en-US')+' output tokens. Retries are billed separately.';
  $('scan').textContent=todo.length?'Scan chapters':'Reuse scanned chapters';
}
function drawPlan(){
  $('chapters').replaceChildren();
  for(const c of plan){
    const row=make('div');row.className='chapterRow';
    const check=make('input');check.type='checkbox';check.checked=c.selected;check.setAttribute('aria-label','Scan '+c.title);
    const name=make('input');name.type='text';name.value=c.title;name.setAttribute('aria-label','Chapter title');
    const dest=make('select');dest.setAttribute('aria-label','Add or update chapter');dest.add(new Option('Add as new chapter',''));
    for(const old of book.chapters)dest.add(new Option('Update '+old.title,old.id));
    dest.value=c.old;
    const info=make('small');
    function describe(){
      const old=book.chapters.find(x=>x.id===c.old);
      info.textContent=(old?(old.body===c.body?'Unchanged text':'Revised text'):'New chapter')+' · '+countLabel(c.tasks.length,'batch','batches')+' · '+c.body.slice(0,86);
    }
    check.onchange=()=>{c.selected=check.checked;tally();};
    name.oninput=()=>{c.title=name.value.trim();};
    dest.onchange=()=>{c.old=dest.value;c.id=c.old||crypto.randomUUID();describe();};
    describe();row.append(check,name,dest,info);$('chapters').append(row);
  }
  tally();
}
function captureFile(file){
  if(!file)return;
  if(!/\.(txt|md|markdown)$/i.test(file.name)){notify('Choose a plain text or Markdown file.');return;}
  file.text().then(text=>{$('text').value=text;if(!$('title').value)$('title').value=file.name.replace(/\.[^.]+$/,'');invalidate();notify('Loaded '+file.name+'. Select Preview chapters to continue.');}).catch(()=>notify('Unable to read this file.'));
}
$('file').onchange=e=>captureFile(e.target.files[0]);
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('drag');};
$('drop').ondragleave=()=>$('drop').classList.remove('drag');
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('drag');if(!busy&&!setup)captureFile(e.dataTransfer.files[0]);};
$('text').oninput=invalidate;
$('project').onchange=()=>handle(async()=>{setup=true;busyInputs();try{await loadBook($('project').value);}finally{setup=false;busyInputs();}});
$('preview').onclick=()=>handle(()=>preview(false));
$('resume').onclick=()=>handle(()=>preview(true));
$('pause').onclick=()=>{stop=true;$('pause').disabled=true;notify('Scan paused. Active requests will finish and save their results.');};
function handle(fn){Promise.resolve().then(fn).catch(e=>notify(e.message||'The operation could not be completed.'));}

async function run(){
  if(busy||setup)return;
  const chosen=plan.filter(c=>c.selected),key=$('key').value.trim();
  if(!chosen.length||chosen.some(c=>!c.title)||new Set(chosen.map(c=>c.id)).size!==chosen.length)throw Error('Select at least one chapter, name each one and choose a different destination for each update.');
  if(selectedTasks().length&&!key){$('key').focus();throw Error('Enter your Meta API key to scan these chapters.');}
  if(!navigator.locks)throw Error('Open this page in a browser with Web Locks support to scan.');
  busy=true;stop=false;busyInputs();$('key').value='';$('pause').hidden=false;$('pause').disabled=false;
  for(const c of $('chapters').querySelectorAll('input,select'))c.disabled=true;
  try{
    await navigator.locks.request('ember-scan-'+book.id,{ifAvailable:true},async lock=>{
      if(!lock)throw Error('This universe is being scanned in another tab.');
      const current=await read('books',book.id);
      if((current?.revision||0)!==book.revision)throw Error('Another tab updated this universe. Select it again to load the latest changes.');
      cache=new Map((await read('cache',book.id,true)).map(r=>[r.hash,r]));
      const updates=new Map(chosen.map(c=>[c.id,{id:c.id,title:c.title,body:c.body,tasks:c.tasks.map(t=>({hash:t.hash,spans:t.spans}))}]));
      const oldIds=new Set(book.chapters.map(c=>c.id));
      const nextBook={...book,title:$('title').value.trim(),collection:$('collection').value.trim(),revision:book.revision+1,
        chapters:[...book.chapters.map(c=>updates.get(c.id)||c),...[...updates.values()].filter(c=>!oldIds.has(c.id))]};
      await save([['books',nextBook]]);book=nextBook;
      let opt=[...$('project').options].find(o=>o.value===book.id);
      if(!opt){opt=new Option('',book.id);$('project').add(opt);}opt.textContent=[book.collection,book.title].filter(Boolean).join(' / ');$('project').value=book.id;$('resume').hidden=false;
      showDestination();
      const queue=selectedTasks();let cursor=0,done=0,error='';
      const todo=queue.length,parallel=Number($('workers').value);
      async function work(){
        while(!stop&&cursor<todo){
          const {task,locations}=queue[cursor++];
          let extendedOutput=false;
          for(let attempt=1;attempt<=3;attempt++){
            const r={id:crypto.randomUUID(),book:book.id,collection:book.collection,title:book.title,locations,hash:task.hash,model:MODEL,
              outputLimit:extendedOutput?RETRY_OUTPUT:OUTPUT,status:'Pending response',sentAt:new Date().toISOString(),cost:null};
            await save([['receipts',r]]);
            notify(locations[0].title+' · Scanning batch '+locations[0].batch+' ('+done+' of '+todo+' complete)');
            let status=0,payload={};
            try{
              const resp=await fetch('/api/scan',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Ember-Key':key},
                body:JSON.stringify({target:task.target,context:task.context,extendedOutput})});
              status=resp.status;payload=await resp.json();
              if(!resp.ok||!Array.isArray(payload.rows))throw Error(payload.error||'The service could not scan this batch.');
            }catch(e){
              Object.assign(r,{receivedAt:new Date().toISOString(),cost:payload.cost??null,usage:payload.usage,responseId:payload.responseId,
                priceVersion:payload.priceVersion,status:e.message});
              await save([['receipts',r]]);
              if(payload.code==='output_limit'&&!extendedOutput&&attempt<3&&!stop){
                extendedOutput=true;
                continue;
              }
              if(status===429&&attempt<3&&!stop){
                const delay=Number(payload.retryAfter)||2**attempt;
                if(delay<=60){await new Promise(resolve=>setTimeout(resolve,delay*1000));if(!stop)continue;}
              }
              error=r.status;stop=true;break;
            }
            Object.assign(r,{receivedAt:new Date().toISOString(),cost:payload.cost??null,usage:payload.usage,responseId:payload.responseId,
              priceVersion:payload.priceVersion,excluded:payload.excluded,status:'Complete'});
            const hit={id:book.id+'/'+task.hash,book:book.id,hash:task.hash,rows:payload.rows};
            await save([['receipts',r],['cache',hit]]);cache.set(task.hash,hit);done++;break;
          }
        }
      }
      const workers=await Promise.allSettled(Array.from({length:Math.min(parallel,todo)},()=>work().catch(e=>{stop=true;throw e;})));
      const failed=workers.find(w=>w.status==='rejected');if(failed)throw failed.reason;
      tally();notify(error|| (done===todo?'Selected chapters are ready.':'Scan paused. Resume to continue from the last saved batch.'));
    });
  }finally{
    busy=false;busyInputs();$('pause').hidden=true;for(const c of $('chapters').querySelectorAll('input,select'))c.disabled=false;
    showDestination();
  }
}
$('scan').onclick=()=>handle(run);


function showDestination(){
  const id=saved()?book.id:'';
  if(id)sessionStorage.setItem('lastCustomUniverse',id);
  $('viewUniverse').hidden=!id;
  $('viewUniverse').href=universeLink('custom',id);
  $('viewUniverse').textContent='Open '+book.title;
  $('destinationNote').textContent=id?'New chapters will be added to '+book.title+'.':'';
  history.replaceState(null,'',universeLink('library',id));
}
const initialId=new URLSearchParams(location.search).get('universe')||'';
try{await loadBook(initialId);}
catch(e){await loadBook();notify(e.message);}
