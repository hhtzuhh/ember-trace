export const $=id=>document.getElementById(id);
export const make=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
export const countLabel=(n, singular, plural=singular+'s')=>n+' '+(n===1?singular:plural);
export const amount=value=>'US$'+value.toFixed(5);
export const notify=text=>{$('notice').textContent=text;$('notice').hidden=!text;};
const db=await new Promise((resolve,reject)=>{
  const request=indexedDB.open('ember-atlas-reader',1);
  request.onupgradeneeded=()=>{
    for(const name of ['books','cache','receipts']){
      const store=request.result.createObjectStore(name,{keyPath:'id'});
      if(name!=='books')store.createIndex('book','book');
    }
  };
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>{notify('Unable to open storage in this browser.');reject(request.error);};
});
export function read(store,id,all=false){
  return new Promise((resolve,reject)=>{
    const s=db.transaction(store).objectStore(store);
    const q=all?(id?s.index('book').getAll(id):s.getAll()):s.get(id);
    q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
  });
}
export function save(entries){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction([...new Set(entries.map(([s])=>s))],'readwrite');
    for(const [name,value] of entries)tx.objectStore(name).put(value);
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Could not save changes.'));tx.onerror=()=>reject(tx.error);
  });
}

export function listUniverses() {
  return new Promise((resolve,reject)=>{
    const result=[];
    const cursor=db.transaction('books').objectStore('books').openCursor();
    cursor.onsuccess=()=>{
      const item=cursor.result;
      if(!item){resolve(result.sort((a,b)=>a.label.localeCompare(b.label)));return;}
      const {id,collection,title}=item.value;
      result.push({id,label:[collection,title].filter(Boolean).join(' / ')});
      item.continue();
    };
    cursor.onerror=()=>reject(cursor.error);
  });
}

export function universeLink(page,id){
  return '/'+page+'.html'+(id?'?universe='+encodeURIComponent(id):'');
}
