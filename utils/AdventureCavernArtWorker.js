/* BM_CAVERN_ART_V1 — paints the maps of the caverns off the page. The work itself is in AdventureCavernWorkshop. */
'use strict';
importScripts(...['Atlas','Relief','Props','Painter','Workshop'].map(n=>`AdventureCavern${n}.js${self.location.search}`));
const shop=fetch('../'+BMAdventureCavernAtlas.SRC+self.location.search).then(r=>{if(!r.ok)throw Error('Folha das Cavernas ausente.');return r.arrayBuffer();}).then(BMAdventureCavernAtlas.art).then(BMAdventureCavernWorkshop.create);
onmessage=async e=>{try{const r=(await shop)(e.data);if(r)postMessage(r,r.frames.map(f=>f.data.buffer));}catch(error){postMessage({failed:String(error?.message??error)});}};
