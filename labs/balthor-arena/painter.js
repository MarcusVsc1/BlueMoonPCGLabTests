/* Laboratory of Balthor (15L.2A, 15L.2B) — paints structure + finish. The still parts go once to a canvas; stairs, towers and dragon are drawn each frame.
 * Tiles are composed in their own 48 px grid and only then brought to 32 px, as the game does. */
(function(root){'use strict';
const A=root.BMBalthorAtlas.art,S=root.BMBalthorStructure,F=root.BMBalthorFinish,K=2/3,Q=24,Z=32,U=1/K;
const canvas=(w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;return o;},smooth=c=>{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';return c;};
function create(img,dragonImg){
 const put=(c,k,x,y,w,h)=>{const [sx,sy,sw,sh]=A[k];c.drawImage(img(),sx,sy,sw,sh,x,y,w??sw*K,h??sh*K);};
 // Pieces at native size, reduced once: a sprite is never resampled while it moves.
 const pieces=new Map(),piece=(k,cut)=>{const id=k+(cut??'');let o=pieces.get(id);if(!o){const [x,y,w,h]=A[k],[cx,cy,cw,ch]=cut??[0,0,w,h];o=canvas(Math.round(cw*K),Math.round(ch*K));smooth(o.getContext('2d')).drawImage(img(),x+cx,y+cy,cw,ch,0,0,o.width,o.height);pieces.set(id,o);}return o;};
 /* RPG Maker autotile, by quarters of 24 px. Source space. */
 function top(c,mat,mask,x0,y0,w,h){const [sx,sy]=A['mat_'+mat],m=(x,y)=>mask(x,y);for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!m(x,y))continue;for(let qy=0;qy<2;qy++)for(let qx=0;qx<2;qx++){const dx=qx?1:-1,dy=qy?1:-1,hs=m(x+dx,y),vs=m(x,y+dy),ds=m(x+dx,y+dy);
   const [tx,ty]=hs&&vs?ds?[qx?1:2,qy?3:4]:[2+qx,qy]:hs?[qx?1:2,qy?5:2]:vs?[qx?3:0,qy?3:4]:[qx?3:0,qy?5:2];c.drawImage(img(),sx+tx*Q,sy+ty*Q,Q,Q,(x0+x)*48+qx*Q,(y0+y)*48+qy*Q,Q,Q);}}}
 /* Face of a wall, `rows` quarters high, from column `x` in pixels of the source. */
 function face(c,mat,x,y,cols,rows){const [sx,sy]=A['mat_'+mat];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const tx=i===0?0:i===cols-1?3:1+(i-1)%2,ty=j===0?0:j===rows-1?3:1+(j-1)%2;c.drawImage(img(),sx+tx*Q,sy+144+ty*Q,Q,Q,x+i*Q,y+j*Q,Q,Q);}}
 const tile=(c,k,r)=>{const [sx,sy]=A[k];c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();for(let y=0;y<r.h;y+=48)for(let x=0;x<r.w;x+=48)c.drawImage(img(),sx,sy,48,48,r.x+x,r.y+y,48,48);c.restore();};
 const up=r=>({x:r.x*U,y:r.y*U,w:r.w*U,h:r.h*U}),chance=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
 /* One tier: soft shadow on what is below, front face and paved surface with a lit edge. */
 function tier(c,t,m,n){const s=up(t.surface),f=up(t.face),l=up(t.sill);// Hard steps, no blur: the lowest tier throws the longest shadow, on the floor.
  const deep=t.i?1:1.7;for(const [k,al] of [[1,.15],[.66,.17],[.33,.2]]){const b=Math.round(15*deep*k),r=Math.round(20*deep*k);c.fillStyle=`rgba(6,8,16,${al})`;c.fillRect(l.x+6,l.y+l.h,l.w+r-6,b);c.fillRect(l.x+l.w,l.y+26,r,l.h-26);}c.fillStyle='rgba(6,8,16,.24)';c.fillRect(l.x-7,l.y+18,7,l.h-18);
  tile(c,'floor_'+m.top,s);c.fillStyle=`rgba(8,10,20,${.2*(n-1-t.i)/Math.max(1,n-1)})`;c.fillRect(s.x,s.y,s.w,s.h);face(c,m.face,f.x,f.y,Math.round(f.w/Q),f.h/Q);
  if(m.trim){const [sx,sy]=A['mat_'+m.trim];for(let x=0;x<f.w;x+=48)c.drawImage(img(),sx+24,sy+144,48,15,f.x+x,f.y-3,Math.min(48,f.w-x),15);}
  c.fillStyle='rgba(8,10,20,.13)';c.fillRect(f.x,f.y,f.w,f.h);const g=c.createLinearGradient(0,f.y,0,f.y+f.h);g.addColorStop(.35,'rgba(6,8,16,0)');g.addColorStop(1,'rgba(6,8,16,.42)');c.fillStyle=g;c.fillRect(f.x,f.y,f.w,f.h);
  c.fillStyle='rgba(8,10,18,.75)';c.fillRect(l.x-1.5,l.y,3,l.h);c.fillRect(l.x+l.w-1.5,l.y,3,l.h);c.fillRect(l.x,l.y-1.5,l.w,3);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(s.x+2,s.y+s.h-3,s.w-4,3);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(s.x+2,s.y+1.5,3,s.h-3);c.fillRect(s.x+2,s.y+1.5,s.w-4,3);}
 function pyramid(c,a,m){a.pyramid.tiers.forEach(t=>tier(c,t,m,a.pyramid.tiers.length));}
 /* Things that stand on the still drawing, with the feet at (x,y). */
 const stand=(c,k,x,y)=>{const p=piece(k);c.drawImage(p,Math.round(x-p.width/2),Math.round(y-p.height));};
 function still(a,theme,material,loose=false){const T=F.themes[theme],m=F.pyramid(theme,material),W=S.COLUMNS,H=S.LINES,o=canvas(W*48,H*48),c=o.getContext('2d'),solid=(x,y)=>y<=0||x<3||x>=24||y>=15&&(x<12||x>14);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const r=chance(x,y),k=T.floor[Math.floor(r*T.floor.length)];put(c,k==='native'?k:'floor_'+k,x*48,y*48,48,48);}
  top(c,T.walls,solid,0,0,W,H);c.fillStyle=`rgba(8,9,16,${T.dim})`;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(solid(x,y))c.fillRect(x*48,y*48,48,48);
  face(c,T.walls,3*48,48,42,4);const h=up(S.hall),e=up(S.entrance);
  // Shade of the walls over the floor.
  let g=c.createLinearGradient(0,h.y,0,h.y+30);g.addColorStop(0,'rgba(6,8,16,.55)');g.addColorStop(1,'rgba(6,8,16,0)');c.fillStyle=g;c.fillRect(h.x,h.y,h.w,30);g=c.createLinearGradient(h.x,0,h.x+22,0);g.addColorStop(0,'rgba(6,8,16,.5)');g.addColorStop(1,'rgba(6,8,16,0)');c.fillStyle=g;c.fillRect(h.x,h.y,22,h.h);c.fillStyle=g=c.createLinearGradient(h.x+h.w,0,h.x+h.w-22,0);g.addColorStop(0,'rgba(6,8,16,.35)');g.addColorStop(1,'rgba(6,8,16,0)');c.fillRect(h.x+h.w-22,h.y,22,h.h);
  g=c.createLinearGradient(0,e.y,0,e.y+e.h);g.addColorStop(0,'rgba(6,8,16,.1)');g.addColorStop(1,'rgba(6,8,16,.8)');c.fillStyle=g;c.fillRect(e.x,e.y,e.w,e.h);
  // Relief slab: where the stairs meet the ground, seen even when they are shut.
  const [sx,sy]=A.relief;c.globalAlpha=.8;c.drawImage(img(),sx,sy,96,96,S.CX*U-48,(a.pyramid.front+4)*U,96,96);c.globalAlpha=1;pyramid(c,a,m);
  const out=canvas(W*Z,H*Z),d=smooth(out.getContext('2d'));d.drawImage(o,0,0,out.width,out.height);
  {const k='gate_'+T.gate,[,,gw,gh]=A[k],w=gw*K,hh=gh*K;put(d,k,S.CX-w/2+(T.gate==='fort'?0:4),S.hall.y-hh+(T.gate==='nature'?38:/* the stone sill, not the plants, stands on the floor */T.gate==='fort'?0:12),w,hh);}
  for(const [k,x] of T.wallOrns)if(!loose||!tall(k))stand(d,'orn_'+k,x*Z,S.hall.y+(k.startsWith('banner')?-8:k.startsWith('col')?18:4));
  if(material==='B'){const p=a.pyramid,t=p.tiers[0];for(const s of [-1,1]){if(m.scree)stand(d,'orn_'+m.scree,S.CX+s*(t.sill.w/2+8),p.front+8);if(m.corner)stand(d,'orn_'+m.corner,S.CX+s*(t.surface.w/2-15),t.face.y-1);}}
  else for(const s of [-1,1]){const t=a.pyramid.tiers[0];stand(d,'ped_block',S.CX+s*(t.surface.w/2-17),t.face.y+2);}
  return out;}
 /* High pieces along the wall: out of the still drawing when asked, because Lyra may walk behind them. */
 const tall=k=>/^col|^spire$|^skull$/.test(k),pillars=theme=>F.themes[theme].wallOrns.filter(([k])=>tall(k)).map(([k,x])=>({k:'orn_'+k,x:x*Z,y:S.hall.y+(k.startsWith('col')?18:4),w:piece('orn_'+k).width,h:piece('orn_'+k).height}));
 /* steps 0..1: how much of the stairs is out; ramp 0..1: how much of them has become a smooth slope. */
 function stairs(c,a,look,{steps,ramp,flow=0},X,Y){if(steps<=0)return;const r=a.pyramid.stair,x=r.x-X,y=r.y-Y,h=Math.round(r.h*steps),band=32/3,s=piece('steps_'+look.steps),p=piece('ramp_'+look.steps);c.save();c.beginPath();c.rect(x,y+r.h-h,r.w,h);c.clip();
  c.fillStyle='#0a0c14';c.fillRect(x,y,r.w,r.h);const rise=(1-steps)*10;for(let v=0;v<r.h;v+=32)c.drawImage(s,x,y+v+rise);
  if(ramp>0){const n=Math.ceil(r.h/band);for(let i=0;i<n;i++){const q=Math.max(0,Math.min(1,ramp*1.6-i/n*.6));if(q<=0)continue;const by=i*band,sh=Math.min(band,r.h-by)*q;c.drawImage(p,0,by%32,96,Math.max(.5,Math.min(32-by%32,sh)),x,y+by,96,sh);}
   if(ramp>=1){const g=c.createLinearGradient(x,0,x+96,0);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.2,'rgba(255,255,255,.12)');g.addColorStop(.5,'rgba(255,255,255,.22)');g.addColorStop(.8,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(0,0,0,.4)');c.fillStyle=g;c.fillRect(x,y,96,r.h);c.fillStyle='rgba(255,255,255,.3)';for(let i=0;i<7;i++){const v=(flow*150+i*37)%(r.h+20)-20;c.fillRect(x+17+(i*29)%62,y+v,1.5,16);}}}
  const g=c.createLinearGradient(0,y,0,y+r.h);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(6,8,16,.28)');c.fillStyle=g;c.fillRect(x,y,r.w,r.h);for(const [w,al] of [[11,.16],[6,.2]]){c.fillStyle=`rgba(6,8,16,${al})`;c.fillRect(x,y,w,r.h);c.fillRect(x+r.w-w,y,w,r.h);}c.fillStyle='rgba(6,8,16,.7)';c.fillRect(x,y,2,r.h);c.fillRect(x+r.w-2,y,2,r.h);c.restore();
  if(steps<1){c.fillStyle='rgba(225,215,200,.5)';for(let i=0;i<9;i++)c.fillRect(x+(i*37+steps*300)%96,y+r.h-h-2-(i*13+steps*90)%9,2,2);}}
 /* Stone slabs of the entrance: shut 0..1. They close from the sides. */
 function entrance(c,theme,shut,X,Y){const e=S.entrance,x=e.x-X,y=e.y-Y,w=e.w/2*shut;if(shut<=0)return;const [sx,sy]=A['mat_'+F.themes[theme].slab],n=e.w/2;c.save();c.beginPath();c.rect(x,y,e.w,28);c.clip();for(const s of [0,1]){const at=s?x+e.w-w:x-n+w;smooth(c).drawImage(img(),sx+12,sy+150,72,42,at,y,n,28);c.fillStyle='rgba(6,8,16,.8)';c.fillRect(s?at:at+n-2,y,2,28);}c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x,y,w,2);c.fillRect(x+e.w-w,y,w,2);c.restore();}

 /* ---- towers ---- crystal cut from its golden stand; the floating core is the same cut mirrored. */
 const CRY=[4,2,40,58],cores=new Map();
 function core(color){let o=cores.get(color);if(!o){const p=piece('cry_'+color,CRY),h=Math.round(p.height*.72);o=canvas(p.width,h*2-4);const c=o.getContext('2d');c.save();c.translate(0,o.height);c.scale(1,-1);c.drawImage(p,0,0,p.width,h,0,0,p.width,h);c.restore();c.drawImage(p,0,0,p.width,h,0,0,p.width,h);cores.set(color,o);}return o;}
 const shape={block:{h:32,lift:28,broken:'ped_blockx'},col:{h:41,lift:35,broken:'ped_colx'},drum:{h:37,lift:36,broken:'ped_drumx'}};
 /* charge 0..1 fills the crystal from the bottom with the colour of the energy: grey is an empty crystal. Returns the centre of the crystal, above the feet. */
 function tower(c,model,{state,charge=0,shake=0,time=0,color,ruin='escombros'},x,y){const b=F.towers[model].base,d=shape[b],gone=state==='dissipada',ped=piece(gone&&ruin!=='coluna'?d.broken:'ped_'+b);c.fillStyle='rgba(6,8,16,.32)';c.beginPath();c.ellipse(x+2,y-3,18,7,0,0,7);c.fill();c.drawImage(ped,Math.round(x-ped.width/2),Math.round(y-ped.height));
  if(gone){const f=piece('frag_'+color),g=piece('frag_grey');c.drawImage(g,Math.round(x-26),Math.round(y-15));c.drawImage(g,Math.round(x-5),Math.round(y-12));c.globalAlpha=.55;c.drawImage(f,Math.round(x-15),Math.round(y-ped.height-(ruin==='coluna'?3:7)));c.globalAlpha=1;return y-ped.height;}
  const sx=Math.round(x+(shake?Math.sin(time*70)*shake:0)),float=b==='drum',bob=float?Math.round(Math.sin(time*2.2)*2):0,pick=k=>float?core(k):b==='col'?piece('cry_'+k,[0,0,48,84]):piece('cry_'+k,CRY),grey=pick('grey'),full=pick(color),w=grey.width,h=grey.height,base=Math.round(y-d.lift-(float?4:0)+bob+(b==='col'?4:0)),fill=Math.round(h*charge);
  if(float){c.fillStyle='rgba(6,8,16,.4)';c.beginPath();c.ellipse(sx,y-d.h+5,9-bob,3.5,0,0,7);c.fill();}
  if(state==='inativa')c.globalAlpha=.92;c.drawImage(grey,Math.round(sx-w/2),base-h);if(fill>0)c.drawImage(full,0,h-fill,w,fill,Math.round(sx-w/2),base-fill,w,fill);c.globalAlpha=1;return base-h*(b==='col'?.62:.5);}

 /* ---- Balthor ---- frame 0..2 of the sheet; lids: derived row; feet at (x,y). */
 const skins=new Map(),EYES=[72,70,68];// first open row of the eyes, by frame
 let scratch=null;
 function skin(row,size){const id=row+':'+size;let o=skins.get(id);if(!o){o=canvas(size*3,size);const c=o.getContext('2d');if(size%120)smooth(c);else c.imageSmoothingEnabled=false;for(let f=0;f<3;f++)c.drawImage(dragonImg(),f*120,row*120,120,120,f*size,0,size,size);skins.set(id,o);}return o;}
 function dragon(c,{size,frame=0,lids=false,half=false/* eyes half shut */,stretch=1,dy=0,dx=0,flash=0,flashColor='#fff',dim=0,alpha=1},x,y){const s=skin(2,size),b=skin(lids?1:0,size),h=Math.round(size*stretch),left=Math.round(x-size/2+dx),foot=Math.round(y+size*.035);c.save();c.globalAlpha=alpha;c.fillStyle='rgba(6,8,16,.2)';for(const [w,h2] of [[.4,.085],[.3,.06]]){c.beginPath();c.ellipse(Math.round(x),Math.round(y-size*.02),size*w,size*h2,0,0,7);c.fill();}c.drawImage(s,frame*size,0,size,size,left,foot-size,size,size);
  scratch??=canvas(size,size);if(scratch.width!==size)scratch.width=scratch.height=size;const o=scratch.getContext('2d');o.globalCompositeOperation='source-over';o.globalAlpha=1;o.clearRect(0,0,size,size);o.drawImage(b,frame*size,0,size,size,0,0,size,size);if(half){const n=Math.round(size*EYES[frame]/120);o.drawImage(skin(1,size),frame*size,0,size,n,0,0,size,n);}o.globalCompositeOperation='source-atop';if(dim){o.globalAlpha=dim;o.fillStyle='#0b1030';o.fillRect(0,0,size,size);}if(flash){o.globalAlpha=flash;o.fillStyle=flashColor;o.fillRect(0,0,size,size);}
  c.imageSmoothingEnabled=h!==size&&size%120!==0;c.drawImage(scratch,0,0,size,size,left,foot-h+Math.round(dy),size,h);c.restore();return {mask:scratch,x:left,y:foot-h+Math.round(dy),w:size,h};}
 return Object.freeze({still,pillars,stairs,entrance,tower,dragon,piece,stand});}
root.BMBalthorPainter=Object.freeze({create,canvas,smooth});})(globalThis);
