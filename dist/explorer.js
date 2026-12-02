'use strict';

function loadAtlasScript(src) {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.onload=resolve;
    script.onerror=()=>reject(new Error('Unable to load '+src));
    document.head.append(script);
  });
}

window.atlasBookReady=(async()=>{
  if(location.pathname==='/custom.html'){
    const {loadCustomUniverse}=await import('./studio/custom.mjs');
    window.atlasData=await loadCustomUniverse();
    return;
  }
  await Promise.all(['balzac-catalog.js','book-data.js','cesar-data.js','book.js'].map(loadAtlasScript));
  await loadBalzac();
})();
