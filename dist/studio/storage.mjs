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


// The example keeps the original scan ID so earlier browser copies, including edits,
// take precedence. Install its book, batch cache and receipts in one transaction.
const aliceExample = {id: '23830cb9-a803-4c1e-80c7-d63dfeb9ea22', label: 'Alice’s Adventures in Wonderland'};

export async function prepareUniverse(id) {
  if (id !== aliceExample.id || await read('books', id)) return;
  const response = await fetch(new URL('./alice-universe.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load the saved Alice scan. Reload to try again.');
  const {book, hits, receipts} = await response.json();
  if (book.id !== id) throw new Error('The saved Alice scan has an unexpected ID.');

  await new Promise((resolve, reject) => {
    const tx = db.transaction(['books', 'cache', 'receipts'], 'readwrite');
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || new Error('Could not save the Alice scan.'));
    const books = tx.objectStore('books');
    const existing = books.getKey(id);
    existing.onsuccess = () => {
      if (existing.result !== undefined) return;
      books.add(book);
      for (const hit of hits) tx.objectStore('cache').add(hit);
      for (const receipt of receipts) tx.objectStore('receipts').add(receipt);
    };
  });
}

export function listUniverses() {
  return new Promise((resolve,reject)=>{
    const result=[];
    const cursor=db.transaction('books').objectStore('books').openCursor();
    cursor.onsuccess=()=>{
      const item=cursor.result;
      if(!item){
        if(!result.some(u=>u.id===aliceExample.id))result.push(aliceExample);
        resolve(result.sort((a,b)=>a.label.localeCompare(b.label)));
        return;
      }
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
