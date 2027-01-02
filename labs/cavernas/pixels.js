/* Laboratory of the caverns — pixels of an atlas without a canvas (15M.2B): LibreWolf gives false values to whoever reads one back. Reads only what the
 * atlas is written as: PNG, 8 bits, RGBA, not interlaced. The same code serves the page and Node. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMCavernasPixels=api;})(globalThis,function(){'use strict';
async function decode(bytes){const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),v=new DataView(b.buffer,b.byteOffset,b.byteLength),parts=[];let w=0,h=0;
 for(let p=8;p<b.length;){const n=v.getUint32(p),t=String.fromCharCode(...b.subarray(p+4,p+8));if(t==='IHDR'){w=v.getUint32(p+8);h=v.getUint32(p+12);if(b[p+16]!==8||b[p+17]!==6||b[p+20])throw Error('Atlas em formato inesperado.');}else if(t==='IDAT')parts.push(b.subarray(p+8,p+8+n));p+=n+12;}
 const raw=new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),s=w*4,d=new Uint8ClampedArray(s*h);
 for(let y=0,i=0;y<h;y++){const f=raw[i++],o=y*s;for(let x=0;x<s;x++,i++){const a=x>3?d[o+x-4]:0,u=y?d[o+x-s]:0,c=x>3&&y?d[o+x-s-4]:0;let k=0;if(f===1)k=a;else if(f===2)k=u;else if(f===3)k=a+u>>1;else if(f===4){const q=a+u-c,A=Math.abs(q-a),B=Math.abs(q-u),C=Math.abs(q-c);k=A<=B&&A<=C?a:B<=C?u:c;}d[o+x]=raw[i]+k&255;}}
 return {w,h,d};}
/* Each cut-out as pixels of its own. */
const split=(img,atlas)=>Object.fromEntries(Object.entries(atlas).map(([n,[x,y,w,h]])=>{const d=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)d.set(img.d.subarray(((y+j)*img.w+x)*4,((y+j)*img.w+x+w)*4),j*w*4);return [n,{w,h,d}];}));
return Object.freeze({decode,split});});
