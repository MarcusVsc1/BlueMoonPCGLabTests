/* BM_BALTHOR_V1 — what hurts in the fight of Balthor, as geometry: burst, Collapse, links, blades and the shelters of the Great Yawn.
 * Pure: pixels, seconds, radians and the numbers of the fight (K). The drawing asks the same functions as the damage. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBalthorArena'):root.BMAdventureBalthorArena);if(common)module.exports=api;else root.BMAdventureBalthorAttacks=api;})(globalThis,function(S){'use strict';
const {hall,inside}=S,rad=Math.PI/180;
/* Half widths of what hurts, never larger than the drawing; of the burst, of each of its two lines. */
const HALF=Object.freeze({rajada:3,colapso:6,ligacao:4});
const HOT=Object.freeze(['energizada','residual','drenando']),CUT=Object.freeze(['energizada','residual']); // states of a tower that burn whoever touches it; states that the sword ends
/* Where the four beams of the Collapse are born, and where the energy of the towers goes. */
const heart=a=>({x:a.pyramid.anchor.x,y:a.pyramid.anchor.y-50});
/* Swing of the beams, as a heavy propeller: it leaves fast and dies away; then it gathers speed the other way and brakes before the end. */
const unit=q=>Math.max(0,Math.min(1,q)),away=(q,p)=>1-(1-unit(q))**p,back=(q,p)=>{q=unit(q);return q<.5?(2*q)**p/2:1-(2-2*q)**p/2;};
const length=k=>k.ida+k.pausa+k.volta;
/* Angle turned, in degrees, t seconds after the beams were born; and its speed, in degrees per second. */
const turned=(k,t)=>k.amplitude*(t<k.ida+k.pausa?away(t/k.ida,k.curva):1-back((t-k.ida-k.pausa)/k.volta,k.curva)),speed=(k,t)=>(turned(k,t+1e-4)-turned(k,Math.max(0,t-1e-4)))/(t<1e-4?t+1e-4:2e-4);
/* The two lines of the burst: sideways place of line k (0, 1), s pixels from the tower, t seconds after it was fired; front: which of them passes over. */
const BRAID=Object.freeze({period:62,spin:16,lead:26,step:5});
const strand=(s,k,t,reach)=>{const a=s/BRAID.period*Math.PI*2-t*BRAID.spin+k*Math.PI;return {off:Math.sin(a)*reach*Math.min(1,s/BRAID.lead),front:Math.cos(a)>=0};};
/* Points of both lines of a burst {p, angle, len, t, reach}, all along or only between two distances. */
function strands(d,from=0,to=d.len){const ux=Math.cos(d.angle),uy=Math.sin(d.angle),first=Math.max(0,Math.floor(from/BRAID.step)),last=Math.min(Math.ceil(to/BRAID.step),Math.ceil(d.len/BRAID.step));
 return [0,1].map(k=>{const run=[];for(let i=first;i<=last;i++){const s=Math.min(d.len,i*BRAID.step),{off,front}=strand(s,k,d.t,d.reach);run.push({x:d.p.x+ux*s-uy*off,y:d.p.y+uy*s+ux*off,front});}return run;});}
/* A link is dangerous after its warning; then it rests and warns again. w: {aviso, ativa, folga}. */
const live=(w,t)=>t>=w.aviso&&(!w.ativa||(t-w.aviso)%(w.ativa+w.folga+w.aviso)<w.ativa),warned=(w,t)=>t<w.aviso||!!w.ativa&&(t-w.aviso)%(w.ativa+w.folga+w.aviso)>=w.ativa+w.folga;
/* First wall in a direction. */
function ray(from,angle,far=2000){const ux=Math.cos(angle),uy=Math.sin(angle);let d=far;const b=hall;if(ux>0)d=Math.min(d,(b.x+b.w-from.x)/ux);if(ux<0)d=Math.min(d,(b.x-from.x)/ux);if(uy>0)d=Math.min(d,(b.y+b.h-from.y)/uy);if(uy<0)d=Math.min(d,(b.y-34-from.y)/uy);
 return Math.max(0,d);}
/* Straight flight of a spinning blade: `bounces` walls and then out of the arena. */
function bounce(p,dt,bounces=3){let {x,y,vx,vy,left}=p;x+=vx*dt;y+=vy*dt;const l=hall.x+8,r=hall.x+hall.w-8,t=hall.y+4,b=hall.y+hall.h-8;if(left>0&&(x<l&&vx<0||x>r&&vx>0)){vx=-vx;x=x<l?2*l-x:2*r-x;left--;}if(left>0&&(y<t&&vy<0||y>b&&vy>0)){vy=-vy;y=y<t?2*t-y:2*b-y;left--;}return {...p,x,y,vx,vy,left,hits:bounces-left,out:left<=0&&!inside({x,y},{x:hall.x-90,y:hall.y-90,w:hall.w+180,h:hall.h+180})};}
/* Ground that a tower covers from what comes from the dragon: opens with the distance, as a shadow does. The drawing uses these same corners. */
const SHADE=Object.freeze({half:23,near:8,far:100});
function shelter(a,i){const o=a.pyramid.anchor,t=a.towers[i],x=t.x-o.x,y=t.low.y-o.y,d=Math.hypot(x,y),ux=x/d,uy=y/d,at=(l,s)=>({x:o.x+ux*l-uy*s*SHADE.half*l/d,y:o.y+uy*l+ux*s*SHADE.half*l/d});return {d,ux,uy,corners:[at(d+SHADE.near,-1),at(d+SHADE.near,1),at(d+SHADE.far,1),at(d+SHADE.far,-1)]};}
function sheltered(a,x,y){const o=a.pyramid.anchor;return a.towers.findIndex((_,i)=>{const s=shelter(a,i),l=(x-o.x)*s.ux+(y-o.y)*s.uy;return l>=s.d+SHADE.near&&l<=s.d+SHADE.far&&Math.abs((y-o.y)*s.ux-(x-o.x)*s.uy)<=SHADE.half*l/s.d;});}
/* Distance from a segment to a box {x,y,w,h} given by its centre: 0 when they meet. */
function apart(p,q,b){const l=b.x-b.w/2,r=b.x+b.w/2,t=b.y-b.h/2,m=b.y+b.h/2,dx=q.x-p.x,dy=q.y-p.y;let lo=0,hi=1,meet=true;for(const [s,v,a0,z] of [[p.x,dx,l,r],[p.y,dy,t,m]]){if(Math.abs(v)<1e-9){if(s<a0||s>z)meet=false;continue;}const u=(a0-s)/v,w=(z-s)/v;lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));}if(meet&&lo<=hi)return 0;
 const box=e=>Math.hypot(Math.max(l-e.x,0,e.x-r),Math.max(t-e.y,0,e.y-m)),n=dx*dx+dy*dy||1,line=(x,y)=>{const k=Math.max(0,Math.min(1,((x-p.x)*dx+(y-p.y)*dy)/n));return Math.hypot(p.x+dx*k-x,p.y+dy*k-y);};return Math.min(box(p),box(q),line(l,t),line(r,t),line(l,m),line(r,m));}

const end=(o,a,n)=>({x:o.x+Math.cos(a)*n,y:o.y+Math.sin(a)*n});
const burst=(K,g)=>g.len*Math.min(1,g.t/K.saida);
/* The four beams: north, east, south and west when they are born, from Balthor to the walls, over anything in between. */
function beams(b,K,arena){const c=b.collapse;if(!c||c.stage==='transferencia')return [];const o=heart(arena),a=(c.stage==='giro'?turned(K.colapso,c.t):0)*rad*c.dir;return [0,1,2,3].map(i=>{const angle=a+(i-1)*Math.PI/2;return {i,angle,len:ray(o,angle)};});}
/* Everything that hurts now, as drawn: segments with a half width, and the towers themselves. */
function dangers(b,K,arena){const out=[];b.towers.forEach((t,i)=>{const c=arena.towers[i].core;if(HOT.includes(t.state))out.push({kind:'contato',i,box:arena.towers[i].touch});if(t.gun?.phase==='fogo'){const len=burst(K,t.gun);out.push({kind:'rajada',i,p:c,q:end(c,t.gun.angle,len),half:HALF.rajada,angle:t.gun.angle,len,t:t.gun.t,reach:K.helice});}});
 if(b.collapse?.stage==='giro')for(const f of beams(b,K,arena)){const c=heart(arena);out.push({kind:'colapso',i:f.i,p:c,q:end(c,f.angle,f.len),half:HALF.colapso});}
 for(const l of b.links)if(live(K.ligacao,l.t))out.push({kind:'ligacao',p:arena.towers[l.a].low,q:arena.towers[l.b].low,half:HALF.ligacao});return out;}
/* The burst hurts where one of its lines is, not in the whole breadth of the pair. */
function braided(d,box){if(apart(d.p,d.q,box)>d.reach+d.half)return false;const s=(box.x-d.p.x)*Math.cos(d.angle)+(box.y-d.p.y)*Math.sin(d.angle),r=(box.w+box.h)/2+d.half;return strands(d,s-r,s+r).some(run=>run.some((q,i)=>i>0&&apart(run[i-1],q,box)<=d.half));}
const meets=(d,box)=>d.box?S.cross(d.box,{x:box.x-box.w/2,y:box.y-box.h/2,w:box.w,h:box.h}):d.reach?braided(d,box):apart(d.p,d.q,box)<=d.half;
return Object.freeze({HALF,HOT,CUT,SHADE,BRAID,heart,turned,speed,length,strand,strands,live,warned,ray,bounce,shelter,sheltered,apart,burst,beams,dangers,meets});});
