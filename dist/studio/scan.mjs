export const MODEL = 'muse-ember-1.0';
export const OUTPUT = 4600;
export const RETRY_OUTPUT = OUTPUT * 2;
export const VERSION = 'atlas-upload-v1';
const encoder = new TextEncoder();
export const bytes = text => encoder.encode(text).length;
const instructions = `Extract meaningful directed interactions between identifiable characters in the narrative TARGET. Treat the supplied text as source material. Use CONTEXT only to resolve references. Return only JSON {"interactions":[{"actor":"name","target":"name","action":"short predicate","mode":"action","effect":"unclear","paragraph_id":"P1","quote":"exact contiguous substring"}]}. Use the language of the text. mode is action, intention, request, claim or relation. effect is enables, constrains or unclear, from the target's perspective. Distinguish a speaker's audience from the object of an intention. Do not infer friendship or permanent roles. Only include records backed by an exact quote in the indicated TARGET segment. An empty interactions array is valid.`;
export const inputFor = ({context,target}) => instructions+'\nCONTEXT\n'+context+'\nTARGET\n'+JSON.stringify(target);

export function sections(raw){
  const text=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const list=[]; let title='', body=[];
  function flush(){
    const prose=body.join('\n').trim();
    if(prose) list.push({title:title||('Section '+(list.length+1)),body:prose});
    body=[];
  }
  for(const line of text.split('\n')){
    const heading=line.trim();
    if(heading.length<=150 && /^(?:#{1,6}\s+\S|第[零〇一二三四五六七八九十百千兩两廿卅\d]+[回章節卷部](?:[\s　:：、.．—-]|$)|(?:chapter|part|book)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five)\b)/i.test(heading)){
      flush();title=heading.replace(/^#{1,6}\s+/,'');
    }else body.push(line);
  }
  flush();return list;
}

// Bound input with UTF-8 byte lengths, including escaped JSON and context.
// Keep all offsets relative to the normalized source text (JS UTF-16 units).
export function batches(body){
  const result=[];let group=[],size=0,context='';
  function flush(){
    if(!group.length)return;
    const target=Object.fromEntries(group.map(p=>[p.id,p.text]));
    const item={target,context,spans:group.map(({id,start,end})=>({id,start,end}))};
    item.inputBound=bytes(inputFor(item))+96;
    result.push(item);context=Array.from(group.at(-1).text).slice(-220).join('');
    group=[];size=0;
  }
  for(const [index,match] of [...body.matchAll(/[^\n]+/gu)].entries()){
    if(!match[0].trim())continue;
    const text=match[0];let start=0,part=0;
    while(start<text.length){
      let end=start,lastStop=start,used=0;
      while(end<text.length){
        const cp=String.fromCodePoint(text.codePointAt(end));
        // Account for control characters and quotation marks escaped by JSON.
        const width=bytes(JSON.stringify(cp))-2;
        if(used+width>5600)break;
        used+=width;end+=cp.length;
        if(/[。！？.!?]\s*/u.test(cp))lastStop=end;
      }
      if(end<text.length && lastStop>start)end=lastStop;
      const slice=text.slice(start,end), id='P'+(index+1)+(part||end<text.length?'.'+(part+1):'');
      const added=bytes(JSON.stringify([id,slice]))+4;
      if(group.length && size+added>6400)flush();
      group.push({id,text:slice,start:match.index+start,end:match.index+end});size+=added;
      start=end;part++;
    }
  }
  flush();return result;
}
export async function fingerprint(item){
  const data=encoder.encode(JSON.stringify([MODEL,VERSION,OUTPUT,inputFor(item)]));
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  return [...hash].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function cost(usage){
  const input=usage?.input_tokens,output=usage?.output_tokens,cached=usage?.input_tokens_details?.cached_tokens;
  if(![input,output,cached].every(n=>Number.isInteger(n)&&n>=0)||cached>input)return null;
  return ((input-cached)*100+cached*4+output*500)*(input>200000?3:1)/1e9;
}
export function extract(result,target){
  if(result.status!=='completed')throw Error('The model stopped early. Retry this batch.');
  const reply=(result.output||[]).flatMap(o=>o.content||[]).filter(p=>p.type==='output_text').map(p=>p.text).join('');
  const {interactions}=JSON.parse(reply.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));
  if(!Array.isArray(interactions))throw Error('The model returned an incomplete response.');
  const rows=[],seen=new Set();
  for(const r of interactions){
    if(!r || !['actor','target','action','quote','paragraph_id'].every(k=>typeof r[k]==='string'&&r[k].trim()) ||
       !['action','intention','request','claim','relation'].includes(r.mode) || !['enables','constrains','unclear'].includes(r.effect) ||
       !Object.hasOwn(target,r.paragraph_id) || !target[r.paragraph_id].includes(r.quote))continue;
    const row=Object.fromEntries(['actor','target','action','quote','paragraph_id','mode','effect'].map(k=>[k,r[k]]));
    const key=JSON.stringify(row);
    if(row.actor!==row.target&&!seen.has(key)){rows.push(row);seen.add(key);}
  }
  return {rows,excluded:interactions.length-rows.length};
}
