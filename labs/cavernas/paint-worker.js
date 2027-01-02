/* Laboratory of the caverns — paints the maps of a phase ahead of time, off the page (15M.2B). Each message is a list of maps; each answer, one of them. */
'use strict';
importScripts(...['relief','props','finish','pixels','atlas-b2'].map(n=>n+'.js'+self.location.search));
const art=fetch('recursos/cavernas-b2.png?v=2').then(r=>{if(!r.ok)throw Error('Recurso ausente: cavernas-b2.png');return r.arrayBuffer();}).then(b=>BMCavernasPixels.decode(new Uint8Array(b))).then(p=>BMCavernasPixels.split(p,BMCavernasAtlasB2));
onmessage=async e=>{const a=await art;for(const q of e.data){const t=performance.now(),r=BMCavernasFinish.paint(q.map,q.regions,a,q.options);postMessage({id:q.id,ms:performance.now()-t,...r},r.frames.map(f=>f.buffer));}};
