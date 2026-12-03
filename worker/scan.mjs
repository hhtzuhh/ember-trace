import {MODEL,OUTPUT,RETRY_OUTPUT,inputFor,bytes,extract,cost} from '../dist/studio/scan.mjs';

export async function scanBatch(request, key){
  const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
  if(request.method!=='POST')return reply({error:'Use POST for scan requests.'},405);
  if(request.headers.get('origin') && request.headers.get('origin')!==new URL(request.url).origin)
    return reply({error:'Send scan requests from this site.'},403);
  if (!key) return reply({error:'Configure META_API_KEY in the local project’s .env file and restart the server.'},503);
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
    return reply({error:'Send scan batches as JSON.'},415);
  let item;
  try{
    const text=await request.text();
    if(bytes(text)>22000) return reply({error:'This batch is too large.'},413);
    item=JSON.parse(text);
    if(typeof item.context!=='string'||!item.target||typeof item.target!=='object'||Array.isArray(item.target)||
       !Object.keys(item.target).length||!Object.entries(item.target).every(([id,t])=>/^P\d+(\.\d+)?$/.test(id)&&typeof t==='string'&&t.trim())||
       bytes(inputFor(item))>11000)throw Error();
  }catch{return reply({error:'Invalid batch. Preview the chapters again.'},400);}
  const outputLimit=item.extendedOutput===true?RETRY_OUTPUT:OUTPUT;
  let result,upstream;
  try{
    upstream=await fetch('https://api.meta.ai/v1/responses',{method:'POST',redirect:'error',signal:AbortSignal.timeout(170000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:MODEL,input:inputFor(item),reasoning:{effort:'low'},max_output_tokens:outputLimit})});
    result=await upstream.json();
  }catch{return reply({error:'The connection ended before a complete response arrived. Usage is unknown.'},502);}
  const receipt={model:MODEL,responseId:result.id||null,usage:result.usage||null,cost:cost(result.usage),priceVersion:'Meta standard 2026-12-02'};
  if(!upstream.ok){
    const msg=upstream.status===401||upstream.status===403?'Meta rejected the local server credentials. Check .env and restart the server.':upstream.status===429?'Meta is rate-limiting requests.':'Meta returned HTTP '+upstream.status+'.';
    return reply({...receipt,error:msg,retryAfter:upstream.headers.get('retry-after')},upstream.status);
  }
  try{return reply({...receipt,...extract(result,item.target)});}
  catch{
    const truncated=result.incomplete_details?.reason==='max_output_tokens'||result.usage?.output_tokens===outputLimit;
    if(truncated)return reply({...receipt,code:'output_limit',error:'The response reached its output token limit.'},422);
    return reply({...receipt,error:'This attempt was recorded. The model response could not be read. Retry the batch.'},422);
  }
}
