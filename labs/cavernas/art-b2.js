/* Laboratory of the caverns — proposal B refined (15M.2B), offered to the pages as one more proposal, `b2`. The three of 15M.2A answer as before. */
(function(root){'use strict';
const B=root.BMCavernasArt,F=root.BMCavernasFinish,X=root.BMCavernasPixels,A=root.BMCavernasAtlasB2,ID='b2',made=new WeakMap();let art=null;
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const load=async()=>{const [,r]=await Promise.all([B.load(),fetch('labs/cavernas/recursos/cavernas-b2.png?v=2')]);if(!r.ok)throw Error('Recurso ausente: cavernas-b2.png');art=X.split(await X.decode(new Uint8Array(await r.arrayBuffer())),A);};
/* Cells whose rock went up or down since the last picture of this map. */
const changed=(a,b)=>{const l=[];for(let y=0;y<b.length;y++)for(let x=0;x<b[0].length;x++)if(a[y][x]!==b[y][x])l.push([x,y]);return l;};
const keyOf=o=>JSON.stringify([o.density??1,o.pieces??true]);
/* Pictures of the three moments of the water as canvases; `over`: what to keep outside the painted part. */
const pictures=(r,over)=>r.frames.map((p,i)=>{const c=canvas(r.W,r.H),d=c.getContext('2d'),v=r.view;if(over)d.drawImage(over[i],0,0);d.putImageData(new ImageData(p,r.W,r.H),0,0,v.x0,v.y0,v.x1-v.x0,v.y1-v.y0);return c;});
/* As `bake` of the other proposals. When only some walls changed, paints that part over the last picture. */
function bake(map,l,id,o={}){if(id!==ID)return B.bake(map,l,id,o);const live=o.live??map.terrain,{scale,...rest}=o,key=keyOf(o),old=made.get(map),last=old?.l===l&&old.key===key?old:null;if(last?.raw){last.b.frames=pictures(last.raw);last.raw=null;}
 const cells=last?changed(last.live,live):null;if(cells&&!cells.length)return last.b;
 const t=performance.now(),W=live[0].length*F.Z,H=(live.length+F.NORTH)*F.Z;let view=cells&&F.touched(cells,W,H);if(view&&(view.x1-view.x0)*(view.y1-view.y0)>W*H*.6)view=null;
 const r=F.paint(map,l,art,{...rest,live,view,plan:last?.b.plan}),b={frames:pictures(r,view&&last.b.frames),north:F.NORTH,style:ID,lights:r.lights,plan:r.plan,ms:performance.now()-t,part:!!view};made.set(map,{l,key,live,b});return b;}
/* Paints maps in a Worker, [map, regions, options] each; whoever asks for one before it is ready has it painted at once, as always. */
let worker=null;const asked=[];
function ahead(list,version=''){if(!worker)try{worker=new Worker('labs/cavernas/paint-worker.js'+version);worker.onmessage=({data:r})=>{const [map,l,o]=asked[r.id];if(!made.has(map))made.set(map,{l,key:keyOf(o),live:map.terrain,raw:r,b:{north:F.NORTH,style:ID,lights:r.lights,plan:r.plan,ms:r.ms,ahead:true}});};worker.onerror=()=>{worker=null;};}catch{return;}
 worker.postMessage(list.map(q=>({id:asked.push(q)-1,map:{terrain:q[0].terrain,entry:q[0].entry,environment:q[0].environment},regions:q[1],options:q[2]})));}
/* The breath of the lights: a soft spot over each source, drawn with the ground. The light itself is already in the picture. */
const spots=new Map();function spot(name,[r,g,b]){let c=spots.get(name);if(!c){c=canvas(128,128);const d=c.getContext('2d'),q=d.createRadialGradient(64,64,0,64,64,64),k=a=>`rgba(${r*255|0},${g*255|0},${b*255|0},${a})`;for(let i=0;i<=8;i++)q.addColorStop(i/8,k((1-i/8)**2.2));d.fillStyle=q;d.fillRect(0,0,128,128);spots.set(name,c);}return c;}
function glow(c,b,ms,x,y){if(!b.lights?.length)return;const w=c.canvas.width,h=c.canvas.height;c.save();c.globalCompositeOperation='lighter';for(const l of b.lights){if(l.r<80)continue;const R=l.r*.62,X=l.x+x,Y=l.y+y;if(X+R<0||Y+R<0||X-R>w||Y-R>h)continue;const k=l.x*.013+l.y*.007,lamp=l.name==='lampada',s=lamp?.5+.28*Math.sin(ms/410+k)+.22*Math.sin(ms/137+k*3):.5+.5*Math.sin(ms/1500+k);c.globalAlpha=(lamp?.05:.06)+(lamp?.07:.08)*s;c.drawImage(spot(l.name,l.color),X-R,Y-R,R*2,R*2);}c.restore();}
const styles={...B.styles,[ID]:{name:'Rocha-mãe escura, aprimorada',note:'a proposta B com contorno, material, luz, água e pontes refeitos'}};
/* The barrier of an arena and its base were approved with B: they stay. */
root.BMCavernasArt=Object.freeze({...B,styles,names:['a','b',ID,'c'],load,bake,ahead,glow,pillar:(c,x,y,wet,id,...r)=>B.pillar(c,x,y,wet,id===ID?'b':id,...r)});})(globalThis);
