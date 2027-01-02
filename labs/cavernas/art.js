/* Laboratory of the caverns — artistic proposals (15M.2A). One painter, three proposals written as data. It reads the finished map and its regions and
 * gives pictures: no cell, collision or draw of the partida changes. It composes at 48 pixels a cell, the scale of the sheets, and reduces to 32 as the
 * game does. Every variation comes from a hash of the cell. */
(function(root){'use strict';
const A=root.BMCavernasAtlas,C=root.BMAdventureArchitecture,T=root.BMAdventureNaturalTerrain,S=root.BMAdventureNaturalShapes,U=48,Q=24,N=C.NORTH,Z=32;
/* wall, floor and patch (second floor, in spots): materials of the atlas. tint: multiplied over the region. rub: loose chips; props: pieces against the
 * walls, [cut-out, weight]. CRY stands for the crystals of the region. */
const CRY='*',I=(wall,floor,patch,tint,rub,props)=>({wall,floor,patch,tint,rub,props});
const spires=s=>[['mound_'+s,4],['spire_'+s,4],['needle_'+s,1.4],['group_'+s,1.6]];
const styles={
 a:{name:'Materiais próprios',note:'cada identidade tem a sua parede e o seu piso',deep:'deep_pedra',pit:'pit_rocha',dim:[.1,.3,.44,.54],identities:{
  rochosa:I('pedra','pedra','escura','#fff4e2','pedra',spires('pedra')),cristalina:I('cristal','escura','cristal','#e6e2ff','pedra',[['cry'+CRY,4],['crytall'+CRY,3],['crybig'+CRY,1.6]]),
  inundada:I('petroleo','pedra','escura','#b9dcd6','pedra',[['mound_pedra',3],['wetrock2',3],['wetrock',2]]),mina:I('terra','terrosa','terra','#f3dcc0','terra',[['mound_terra',3],['posts',2.2],['crate',1.2],['barrel',1],['ore',1.6],['log',1]]),
  profunda:I('escura','escura','noturna','#b4a9cc','pedra',spires('pedra'))}},
 b:{name:'Rocha-mãe escura',note:'uma só rocha em toda a fase; piso, luz e peças dizem a identidade',deep:'deep_pedra',pit:'pit_rocha_escura',dim:[0,.22,.42,.58],identities:{
  rochosa:I('penhasco','pedra','terrosa','#f6e3c8','terra',spires('terra')),cristalina:I('penhasco','escura','cristal','#d9d3f6','pedra',[['cry'+CRY,4],['crytall'+CRY,3.4],['crybig'+CRY,1.8]]),
  inundada:I('penhasco','pedra','escura','#a9cfcb','pedra',[['mound_pedra',3],['wetrock2',3],['wetrock',2]]),mina:I('penhasco','terrosa','terra','#dcc3a8','terra',[['mound_terra',3],['posts',2.6],['crate',1.2],['barrel',1],['ore',1.6],['log',1]]),
  profunda:I('penhasco','escura','noturna','#9c93bd','pedra',spires('pedra'))}},
 c:{name:'Caverna violeta',note:'uma só folha fria para tudo; a identidade fica só na luz e nas peças',deep:'deep_roxa',pit:'pit_rocha_roxa',fade:'fade_roxa',dim:[.14,.36,.5,.6],identities:{
  rochosa:I('roxa','roxa','roxa2','#ffeedd','pedra',spires('pedra')),cristalina:I('roxa','roxa','roxa2','#dcd6ff','pedra',[['cry'+CRY,4],['crytall'+CRY,3.4],['crybig'+CRY,1.8]]),
  inundada:I('roxa','roxa','roxa2','#a8cfe4','pedra',[['mound_pedra',3],['wetrock2',3],['wetrock',2]]),mina:I('roxa','roxa2','roxa','#ffdcb0','terra',[['mound_pedra',3],['posts',2.6],['crate',1.2],['barrel',1],['ore',1.6]]),
  profunda:I('roxa','roxa2','roxa2','#9a8fc4','pedra',spires('pedra'))}}};
const BUILT=new Set(['posts','crate','barrel','ore','log']),PIT='#06050b',GLOW={azul:'70,150,255',violeta:'170,95,255',verde:'70,225,140',vermelha:'255,85,95'};
let sheet=null,battle=null;const cuts=new Map();
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),image=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Recurso ausente: '+src));i.src=src;});
const load=async()=>{[sheet,battle]=await Promise.all([image('labs/cavernas/recursos/cavernas.png?v=1'),image('assets/floor.png')]);};
/* A piece of a cut-out as a canvas of its own, for patterns and multiplied copies. */
function cut(name,x=0,y=0,w=A[name][2],h=A[name][3]){const k=[name,x,y,w,h].join();let c=cuts.get(k);if(!c){c=canvas(w,h);c.getContext('2d').drawImage(sheet,A[name][0]+x,A[name][1]+y,w,h,0,0,w,h);cuts.set(k,c);}return c;}
const put=(c,name,x,y,sx=0,sy=0,w=A[name][2],h=A[name][3],W=w,H=h)=>c.drawImage(sheet,A[name][0]+sx,A[name][1]+sy,w,h,x,y,W,H);
const rnd=k=>(S.hash(k)>>>0)%10000/10000;
const pick=(l,t)=>{let n=t*l.reduce((s,q)=>s+q[1],0);for(const q of l)if((n-=q[1])<0)return q[0];return l.at(-1)[0];};
/* Smooth noise, 0 to 1, on a lattice with one point every `step` cells. */
function noise(seed,w,h,step){const W=Math.ceil(w/step)+2,H=Math.ceil(h/step)+2,l=Float32Array.from({length:W*H},(_,i)=>rnd(seed+':'+i)),e=t=>t*t*(3-2*t);return (x,y)=>{const X=x/step,Y=y/step,i=Math.floor(X),j=Math.floor(Y),a=e(X-i),b=e(Y-j),o=j*W+i;return (l[o]*(1-a)+l[o+1]*a)*(1-b)+(l[o+W]*(1-a)+l[o+W+1]*a)*b;};}
/* A shape with a natural outline from one value (0 to 1) per cell. Gives the filled shape and the line of its edge, in white. */
function shape(w,h,value,seed,{rough=.42,soft=.1,line=.09}={}){const k=Q,W=w*k,H=h*k,fill=canvas(W,H),edge=canvas(W,H),a=fill.getContext('2d'),b=edge.getContext('2d'),p=a.createImageData(W,H),q=b.createImageData(W,H),g=new Float32Array(w*h),n1=noise(seed+'a',w,h,1.1),n2=noise(seed+'b',w,h,.34);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)g[y*w+x]=value(x,y);
 for(let y=0;y<H;y++){const Y=Math.max(0,Math.min(h-1,(y+.5)/k-.5)),j=Math.min(h-2,Math.floor(Y)),v=Y-j;for(let x=0;x<W;x++){const X=Math.max(0,Math.min(w-1,(x+.5)/k-.5)),i=Math.min(w-2,Math.floor(X)),u=X-i,o=j*w+i;
  const s=(g[o]*(1-u)+g[o+1]*u)*(1-v)+(g[o+w]*(1-u)+g[o+w+1]*u)*v,t=s<=0||s>=1?s:s+(n1(x/k,y/k)*.6+n2(x/k,y/k)*.4-.5)*rough,z=(y*W+x)*4;p.data[z]=p.data[z+1]=p.data[z+2]=q.data[z]=q.data[z+1]=q.data[z+2]=255;p.data[z+3]=255*Math.max(0,Math.min(1,(t-.5)/soft+.5));q.data[z+3]=255*Math.max(0,1-Math.abs(t-.5)/line);}}
 a.putImageData(p,0,0);b.putImageData(q,0,0);return {fill,edge};}
/* The quarter of an A2 or A4 ring that goes in a half cell: same(a,b) says whether that neighbour continues the terrain. */
function quarter(i,j,same){const e=i&1,s=j&1,h=same(e?1:-1,0),v=same(0,s?1:-1);if(h&&v&&!same(e?1:-1,s?1:-1))return [U+e*Q,s*Q];return [(h?2-e:e*3)*Q,U+(v?2-s:s*3)*Q];}
const shallowed=(c,x,y,w,h)=>{c.save();c.globalCompositeOperation='source-atop';c.fillStyle='rgba(64,142,150,.55)';c.fillRect(x,y,w,h);c.restore();};
function stub(c,x,y,wet,kind='pedra'){const o=canvas(U,U),d=o.getContext('2d');put(d,'stub_'+kind,2,11,0,0,48,30,44,30);if(wet)shallowed(d,0,28,U,U);c.fillStyle='rgba(6,6,12,.4)';c.beginPath();c.ellipse(x+24,y+36,24,8,0,0,7);c.fill();c.drawImage(o,x,y);if(wet){c.strokeStyle='rgba(222,246,248,.85)';c.lineWidth=2;c.beginPath();c.ellipse(x+24,y+34,23,7,0,0,7);c.stroke();}}
/* The barrier of an arena, standing on its base. c in pixels of the partida. */
function pillar(c,x,y,wet,style='b',k=Z/U){const o=canvas(U,126),d=o.getContext('2d'),kind='pedra';put(d,'pillar_'+kind,0,0);if(wet)shallowed(d,0,104,U,30);c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.fillStyle='rgba(8,8,14,.35)';c.beginPath();c.ellipse(x+24*k,y+40*k,25*k,9*k,0,0,7);c.fill();c.drawImage(o,x,y+(U-126)*k,U*k,126*k);c.restore();}
/* map: terrain, environment; l: its regions; live: terrain as it is now, when puzzles changed it. keep: cells of the content ("x,y"), without pieces.
 * gates and battle: cells of a natural arena. Gives {frames, north}: canvases of 32 pixels a cell, with `north` rows above the map. */
function bake(map,l,id,{live=map.terrain,keep=new Set(),gates=[],battle:dry=[],density=1,scale=Z,pieces=true}={}){
 const y0=styles[id],w=live[0].length,h=live.length,W=w*U,H=(h+N)*U,seed='arte:'+w+'x'+h+':'+map.entry.x+','+map.entry.y,at=(x,y)=>live[y]?.[x]??T.ROCK,rock=(x,y)=>at(x,y)===T.ROCK,reg=(x,y)=>l?.at[Math.max(0,Math.min(h-1,y))][Math.max(0,Math.min(w-1,x))]??0,look=r=>y0.identities[l?.regions[r].identity??'rochosa'],regions=l?l.regions.map((_,i)=>i):[0];
 // What a built crossing goes over; a natural one is ground.
 const over=new Map(),spans=map.environment?.crossings??[];for(const b of spans)if(b.kind!=='pedra'){let n=0;for(const q of b.cells)for(const [a,d] of S.DIR){const v=at(q.x+a,q.y+d);n+=v===T.DEEP||v===T.SHALLOW?1:v===T.ABYSS?-1:0;}for(const q of b.cells)if(!T.walkable(at(q.x,q.y))||at(q.x,q.y)===T.CROSSING)over.set(q.x+','+q.y,n>0?T.DEEP:T.ABYSS);}
 const under=(x,y)=>over.get(x+','+y)??(at(x,y)===T.CROSSING?T.FLOOR:at(x,y)),wet=(x,y)=>{const v=under(x,y);return v===T.SHALLOW||v===T.DEEP;},any=f=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(f(x,y))return true;return false;};
 // Rock takes the value of the ground around it, so that the outline goes on behind the wall.
 const spread=f=>(x,y)=>{if(!rock(x,y))return f(x,y);let n=0,s=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(x+a>=0&&y+b>=0&&x+a<w&&y+b<h&&!rock(x+a,y+b)){n++;s+=f(x+a,y+b);}return n?s/n:0;};
 const layer=()=>{const c=canvas(W,H),d=c.getContext('2d');d.imageSmoothingEnabled=false;return d;},grown=new Map(),
  // A shape over the whole picture: the rows above the map repeat its first one.
  body=(c,o)=>{let m=grown.get(o);if(!m){m=canvas(W,H);const d=m.getContext('2d');d.imageSmoothingEnabled=true;d.drawImage(o,0,0,o.width,1,0,0,W,N*U);d.drawImage(o,0,N*U,W,h*U);grown.set(o,m);}c.drawImage(m,0,0);};
 const filled=(name,sx=0,sy=0)=>{const d=layer();d.fillStyle=d.createPattern(cut(name,sx,sy,U,U),'repeat');d.fillRect(0,0,W,H);return d;},only=(d,mask)=>{d.globalCompositeOperation='destination-in';body(d,mask);d.globalCompositeOperation='source-over';return d.canvas;},flat=(mask,color)=>{const d=layer();d.fillStyle=color;d.fillRect(0,0,W,H);return only(d,mask);};
 const own=regions.map(r=>r?shape(w,h,(x,y)=>reg(x,y)===r?1:0,seed+'r'+r,{rough:.6,soft:.34}).fill:null);
 // Ground
 const g=layer();for(const r of regions){const q=look(r),d=filled('floor_'+q.floor),spots=shape(w,h,()=>.4,seed+'p'+r,{rough:1.5,soft:.3}).fill;d.globalAlpha=({cristal:.3,noturna:.4,terrosa:.45,terra:.4})[q.patch]??.75;d.drawImage(only(filled('floor_'+q.patch),spots),0,0);d.globalAlpha=1;d.globalCompositeOperation='multiply';d.fillStyle=q.tint;d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';if(r)only(d,own[r]);g.drawImage(d.canvas,0,0);}
 {g.globalAlpha=.17;g.drawImage(flat(shape(w,h,()=>.5,seed+'luz',{rough:1,soft:.9}).fill,'#0c0a14'),0,0);g.globalAlpha=1;}
 for(const c of dry)g.drawImage(battle,192,672,U,U,c.x*U,(c.y+N)*U,U,U);
 // Chips and rails: flat, over dry ground that no content uses.
 const free=(x,y)=>at(x,y)===T.FLOOR&&under(x,y)===T.FLOOR&&!keep.has(x+','+y),rails=new Set();
 if(pieces){for(const r of l?.regions??[])if(r.axis){const p=r.axis.path;for(let i=0;i<p.length;){let j=i+1;const dx=p[j]?.[0]-p[i][0],dy=p[j]?.[1]-p[i][1];while(j+1<p.length&&p[j+1][0]-p[j][0]===dx&&p[j+1][1]-p[j][1]===dy)j++;const run=p.slice(i,j+1).filter(([x,y])=>free(x,y));if(run.length>=4)for(const [x,y] of run){rails.add(x+','+y);put(g,dx?'rail_h':'rail_v',x*U,(y+N)*U);}i=Math.max(j,i+1);}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!free(x,y)||rails.has(x+','+y))continue;const t=rnd(seed+'c'+x+':'+y),r=reg(x,y),q=look(r),e=l?.regions[r];if(t>.1*density)continue;const chip=e?.color&&t<.06*density?'chip_'+(e.color.second&&rnd('k'+x+y)<e.color.share?e.color.second:e.color.main):t<.004?'bones':'rub_'+q.rub;g.globalAlpha=.9;put(g,chip,x*U,(y+N)*U);g.globalAlpha=1;}}
 // Behind the rounded foot of a rock that stands in a chasm there is no floor.
 g.fillStyle=PIT;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rock(x,y))for(let j=0;j<2;j++)for(let i=0;i<2;i++){const a=x+(i?1:-1),b=y+(j?1:-1),P=T.ABYSS;if(under(a,y)===P&&(rock(x,b)||under(x,b)===P)||under(x,b)===P&&(rock(a,y)||under(a,y)===P))g.fillRect(x*U+i*Q,(y+N)*U+j*Q,Q,Q);}
 // Water, three pictures
 const hasWet=any(wet),hasDeep=any((x,y)=>under(x,y)===T.DEEP),water=[];
 if(hasWet){const m=shape(w,h,spread((x,y)=>wet(x,y)?1:0),seed+'agua'),deepness=hasDeep&&shape(w,h,(x,y)=>under(x,y)===T.SHALLOW?0:rock(x,y)?spread((a,b)=>under(a,b)===T.SHALLOW?0:1)(x,y):1,seed+'fundo',{rough:.34,soft:.12,line:.16});
  const dist=S.distances(w,h,(x,y)=>under(x,y)===T.DEEP,[].concat(...live.map((row,y)=>row.map((_,x)=>({x,y})).filter(c=>under(c.x,c.y)===T.DEEP&&S.DIR.some(([a,b])=>under(c.x+a,c.y+b)!==T.DEEP)))));
  for(let f=0;f<3;f++){const d=layer();d.globalAlpha=.6;d.drawImage(flat(m.fill,'#63a9ad'),0,0);d.globalAlpha=.42;d.drawImage(only(filled('veil',96*f+Q,U+Q),m.fill),0,0);d.globalAlpha=.6;d.drawImage(flat(m.edge,'#e2f6f4'),0,0);d.globalAlpha=1;
   if(hasDeep){const e=layer(),joined=(x,y)=>wet(x,y)||rock(x,y);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=under(x,y),shore=(v===T.SHALLOW||v===T.ROCK)&&S.DIR.concat([[1,1],[-1,1],[1,-1],[-1,-1]]).some(([a,b])=>under(x+a,y+b)===T.DEEP);if(v!==T.DEEP&&!shore)continue;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const [sx,sy]=shore?[U-Q+i*Q,U+Q+j*Q]:quarter(i,j,(a,b)=>joined(x+a,y+b));put(e,y0.deep,x*U+i*Q,(y+N)*U+j*Q,96*f+sx,sy,Q,Q);}}
    e.globalCompositeOperation='source-atop';const dark=shape(w,h,(x,y)=>under(x,y)===T.DEEP?[.45,.78,.95][Math.min(2,Math.max(0,dist(x,y)))]:rock(x,y)?.4:0,seed+'abaixo',{rough:.2,soft:1.1}).fill;e.globalAlpha=.86;e.drawImage(flat(dark,'#0a2036'),0,0);e.globalAlpha=1;e.globalCompositeOperation='source-over';
    only(e,deepness.fill);d.globalCompositeOperation='source-over';d.drawImage(e.canvas,0,0);const s=layer();s.drawImage(flat(deepness.edge,'#06243a'),0,0);only(s,m.fill);d.globalAlpha=.55;d.drawImage(s.canvas,0,0);d.globalAlpha=1;}
   water.push(d.canvas);}}
 // Everything over the water
 const o=layer();
 if(any((x,y)=>under(x,y)===T.ABYSS)){const p=layer(),pit=(x,y)=>under(x,y)===T.ABYSS,joined=(x,y)=>pit(x,y)||rock(x,y);p.fillStyle=PIT;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pit(x,y))p.fillRect(x*U,(y+N)*U,U,U);p.globalCompositeOperation='source-atop';
  p.globalAlpha=.2;p.drawImage(flat(shape(w,h,()=>.5,seed+'nevoa',{rough:1.3,soft:.9}).fill,'#51608c'),0,0);p.globalAlpha=1;
  // The side of the chasm goes down in the stone of the region and ends in the dark.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pit(x,y)&&!pit(x,y-1))for(let n=0;n<3&&pit(x,y+n);n++){const Y=(y+n+N)*U;if(y0.fade&&n<2)put(p,y0.fade,x*U,Y,(x&1)*U,n*U,U,U);else put(p,'wall_'+look(reg(x,y-1)).wall,x*U,Y,Q,144+Math.min(1,n)*Q*1+Q,U,U);}
  {const down=(x,y)=>{let n=0;while(pit(x,y-n-1))n++;return n;};p.drawImage(flat(shape(w,h,(x,y)=>pit(x,y)?Math.min(1,.14+down(x,y)*.33):pit(x,y+1)?.05:pit(x+1,y)?Math.min(1,.14+down(x+1,y)*.33):pit(x-1,y)?Math.min(1,.14+down(x-1,y)*.33):1,seed+'queda',{rough:.16,soft:1}).fill,PIT),0,0);}
  p.globalCompositeOperation='source-over';
  // The ragged edge belongs to the ground: outside it the floor shows.
  const e=layer();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pit(x,y))for(let j=0;j<2;j++)for(let i=0;i<2;i++){const [sx,sy]=quarter(i,j,(a,b)=>joined(x+a,y+b));put(e,y0.pit,x*U+i*Q,(y+N)*U+j*Q,sx,sy,Q,Q);}
  const lip=layer();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pit(x,y))for(let j=0;j<2;j++)for(let i=0;i<2;i++){const s=(a,b)=>joined(x+a,y+b),L=!s(i?1:-1,0)?8:0,V=!s(0,j?1:-1)?(j?8:5):0;lip.fillStyle='#000';if(L&&V){lip.beginPath();lip.ellipse(x*U+Q,(y+N)*U+Q,Q-L+2,Q-V+2,0,0,7);lip.save();lip.clip();}lip.fillRect(x*U+i*Q+(i?0:L),(y+N)*U+j*Q+(j?0:V),Q-L,Q-V);if(L&&V)lip.restore();}
  p.globalCompositeOperation='destination-in';p.drawImage(lip.canvas,0,0);p.globalCompositeOperation='source-over';p.drawImage(e.canvas,0,0);o.drawImage(p.canvas,0,0);}
 for(const b of spans){if(b.kind==='pedra')continue;const cells=b.kind==='ruina'?b.standing:b.cells,xs=b.cells.map(q=>q.x),ys=b.cells.map(q=>q.y),X=Math.min(...xs),Y=Math.min(...ys),v=b.orientation==='vertical',across=(v?Math.max(...xs)-X:Math.max(...ys)-Y)+1,len=(v?Math.max(...ys)-Y:Math.max(...xs)-X)+1,px=X*U,py=(Y+N)*U,hang=b.kind==='suspensa';
  o.fillStyle='rgba(4,6,12,.34)';for(const q of cells)o.fillRect(q.x*U+(v?6:0),(q.y+N)*U+10,U,U);const has=new Set(cells.map(q=>v?q.y-Y:q.x-X));
  if(hang&&!v){const s=(across*U)/93;put(o,'hang_h',px-6,py,0,0,36,93,36,across*U);for(let x=30;x<len*U-30;x+=48)put(o,'hang_h',px+x,py,60,0,Math.min(48,len*U-30-x),93,Math.min(48,len*U-30-x),across*U);put(o,'hang_h',px+len*U-30,py,270,0,36,93,36,across*U);}
  else for(let n=0;n<len;n++){if(!has.has(n))continue;if(v)put(o,hang?'hang_v':'bridge_v',px,py+n*U,0,0,96,48,across*U,U);else put(o,'bridge_h',px+n*U,py,0,0,48,96,U,across*U);}
  if(hang&&v)for(const y of [-6,len*U-14])for(const x of [-2,across*U-22])put(o,'hang_post',px+x,py+y);}
 // Rock: the surfaces of the architecture of the game, with a stone for each region
 const made=C.classify(live.map(r=>r.map(v=>v===T.ROCK?6:0)),[],{endless:true}),kind=made.kind,k=(i,j)=>kind[j]?.[i],top=(i,j)=>{const q=k(i,j);return q==='wallTop'||q==='void'||q===undefined;},solid=(i,j)=>{const q=k(i,j);return q!==undefined&&q!=='floor';},face=new Map();
 for(const f of made.fronts){const n=new Map();for(let x=f.x0;x<=f.x1;x++){const r=reg(x,f.y+1);n.set(r,(n.get(r)??0)+1);}const r=[...n].sort((a,b)=>b[1]-a[1])[0][0];for(let j=0;j<f.half;j++)for(let i=f.x0*2;i<=f.x1*2+1;i++)face.set(i+','+((f.y+N)*2+1-j),r);}
 const r0=layer(),deep=S.distances(w*2,(h+N)*2,(i,j)=>top(i,j),[].concat(...kind.map((row,j)=>row.map((_,i)=>({x:i,y:j})).filter(c=>top(c.x,c.y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!top(c.x+a,c.y+b))))));
 for(const r of regions){if(r&&look(r).wall===look(0).wall)continue;const d=layer();kind.forEach((row,j)=>row.forEach((_,i)=>{if(top(i,j))put(d,'wall_'+look(r).wall,i*Q,j*Q,...quarter(i,j,(a,b)=>top(i+a,j+b)),Q,Q);}));if(r)only(d,own[r]);r0.drawImage(d.canvas,0,0);}
 r0.globalCompositeOperation='source-atop';kind.forEach((row,j)=>row.forEach((_,i)=>{if(top(i,j)){r0.fillStyle=`rgba(9,8,15,${y0.dim[Math.min(3,Math.max(0,deep(i,j)))]})`;r0.fillRect(i*Q,j*Q,Q,Q);}}));r0.globalCompositeOperation='source-over';
 kind.forEach((row,j)=>row.forEach((q,i)=>{if(q==='floor')return;const px=i*Q,py=j*Q;
  if(top(i,j)){return;}
  let base=0,rise=0;while(k(i,j+base+1)===q)base++;while(k(i,j-rise-1)===q)rise++;const m='wall_'+look(face.get(i+','+j)??0).wall,falls=!base&&under(i>>1,(j>>1)-N+1)===T.ABYSS,sx=(!solid(i-1,j)?0:!solid(i+1,j)?3:1+(i&1))*Q,size=base+rise+1;
  if(size===1){put(r0,m,px,py,sx,144,Q,Q/2);put(r0,m,px,py+Q/2,sx,falls?144+36:144+84,Q,Q/2);}else put(r0,m,px,py,sx,144+(!rise?0:!base&&!falls?3:2-rise%2)*Q,Q,Q);}));
 // Shade that the rock throws on what is around it
 {const s=layer();s.filter='blur(7px) brightness(0)';s.drawImage(r0.canvas,0,7);s.filter='none';o.globalAlpha=.62;o.drawImage(s.canvas,0,0);o.globalAlpha=1;}
 o.drawImage(r0.canvas,0,0);
 const lights=[];
 if(pieces){const taken=new Set(),stand=(name,x,y,wide)=>{const [,,a,b]=A[name],cx=(x+wide/2)*U,py=(y+1+N)*U+3;put(o,name,Math.round(cx-a/2),py-b);};
  for(const f of made.fronts)for(let x=f.x0;x<=f.x1;x++){const y=f.y,key=x+','+y;if(taken.has(key)||keep.has(x+','+(y+1))||!T.walkable(at(x,y+1))&&at(x,y+1)!==T.DEEP||over.has(x+','+(y+1)))continue;const r=reg(x,y+1),q=look(r),e=l?.regions[r],t=rnd(seed+'e'+key);if(t>.42*density)continue;
   let name=pick(q.props,rnd(seed+'n'+key)),light=null;if(name.endsWith(CRY)){const color=e.color.second&&rnd(seed+'k'+key)<e.color.share?e.color.second:e.color.main;name=name.slice(0,-1)+'_'+color;light=[x+.5,y+.6,color,name.startsWith('crybig')?2.6:1.7];}
   if(BUILT.has(name)&&!T.walkable(at(x,y+1)))continue;const wide=Math.ceil(A[name][2]/U),tall=A[name][3];if(x+wide-1>f.x1||Array.from({length:wide},(_,i)=>x+i).some(i=>keep.has(i+','+(y+1))||taken.has(i+','+y))||tall>f.half*Q+(name.startsWith('needle')?Q*3:Q)||name==='posts'&&f.half<4)continue;stand(name,x,y,wide);if(light)lights.push(light);for(let i=-1;i<=wide;i++)taken.add((x+i)+','+y);}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(under(x,y)===T.DEEP&&!over.has(x+','+y)&&S.DIR.every(([a,b])=>under(x+a,y+b)===T.DEEP)&&rnd(seed+'w'+x+':'+y)<.16*density){const c=canvas(48,72),d=c.getContext('2d');put(d,'wetrock2',0,0);shallowed(d,0,46,48,30);o.globalAlpha=.95;o.drawImage(c,x*U,(y+N)*U-24);o.globalAlpha=1;}}
 for(const c of gates)stub(o,c.x*U,(c.y+N)*U,at(c.x,c.y)===T.SHALLOW);
 // Light of each region over what stands on it; its floor has it already.
 {const keepAlpha=canvas(W,H);keepAlpha.getContext('2d').drawImage(o.canvas,0,0);for(let n=0;n<5;n++)o.drawImage(o.canvas,0,0); // Opaque first: over half a shadow `multiply` would paint the light itself.
  o.globalCompositeOperation='multiply';for(const r of regions){const d=layer();d.fillStyle=look(r).tint;d.fillRect(0,0,W,H);if(r)only(d,own[r]);else for(const n of regions.slice(1)){d.globalCompositeOperation='destination-out';body(d,own[n]);}o.globalAlpha=.8;o.drawImage(d.canvas,0,0);}o.globalAlpha=1;o.globalCompositeOperation='destination-in';o.drawImage(keepAlpha,0,0);o.globalCompositeOperation='source-over';}
 const frames=[];for(let f=0;f<(hasWet?3:1);f++){const d=layer();d.drawImage(g.canvas,0,0);if(hasWet)d.drawImage(water[f],0,0);d.drawImage(o.canvas,0,0);d.globalCompositeOperation='lighter';for(const [x,y,color,r] of lights){const X=x*U,Y=(y+N)*U,q=d.createRadialGradient(X,Y,0,X,Y,r*U);q.addColorStop(0,`rgba(${GLOW[color]},.34)`);q.addColorStop(1,`rgba(${GLOW[color]},0)`);d.fillStyle=q;d.fillRect(X-r*U,Y-r*U,2*r*U,2*r*U);}
  const c=canvas(w*scale,(h+N)*scale),z=c.getContext('2d');z.imageSmoothingEnabled=true;z.imageSmoothingQuality='high';z.drawImage(d.canvas,0,0,c.width,c.height);frames.push(c);}
 return {frames,north:N,style:id};}
/* Which of the three pictures of the water shows now: back and forth, as in the sheets. */
const frame=(b,ms)=>b.frames[b.frames.length<2?0:[0,1,2,1][Math.floor(ms/260)%4]];
/* What the planner put on a map: no piece goes there, nor beside it. */
function content(m){const keep=new Set(),near=(c,n)=>{for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)keep.add((c.x+x)+','+(c.y+y));};for(const t of m.things)for(const c of t.cells)near(c,t.kind==='puzzle'||t.kind==='arena'||t.kind==='inimigo'?0:1);for(const c of m.map.anchors??[])near(c,1);return keep;}
function arena(m){const a=m.things.find(t=>t.kind==='arena')?.plan;return a?.cells?{gates:a.gates,battle:a.cells.filter(c=>m.map.terrain[c.y][c.x]===T.FLOOR)}:{};}
root.BMCavernasArt=Object.freeze({styles,load,bake,frame,content,arena,pillar,stub,cut,put,names:Object.keys(styles)});})(globalThis);
