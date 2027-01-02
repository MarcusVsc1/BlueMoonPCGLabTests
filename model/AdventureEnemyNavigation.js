/* Ground pursuit recovery. Aggro, combat clocks and collision remain native. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.BMAdventureEnemyNavigation=factory({
  active:s=>BMAdventureCombat.active(s)&&!BMAdventurePhases.transitioning(s),
  snapshot:s=>BMAdventurePhases.navigation(s,'hostile-ground'),
  domain:s=>root.BMAdventurePuzzleCombatIsolation?.regionForMap(s.map)??null,
  box:e=>CollisionSystem.box(e), arena:(s,e)=>{const a=CombatArena.active(s);return !!a&&!a.members.has(e);}, sealed:s=>!!CombatArena.active(s)
 },new URLSearchParams(root.location?.search||'').get('bmAdventureEnemyNavigation')||'flow');
})(globalThis,function(api,requested){'use strict';
 const mode=['legacy','local','flow'].includes(requested)?requested:'flow';
 const states=new WeakMap(), frames=new WeakMap(), fields=new WeakMap(), stats=new WeakMap();
 const directions=[[0,-1],[-1,0],[1,0],[0,1]], delay=.2, eps=1e-6;
 function metrics(s){let m=stats.get(s);if(!m||m.run!==s._bmAdventure){m={run:s._bmAdventure,scans:0,fields:0,blocks:0,detourSteps:0,noRouteSteps:0};stats.set(s,m);}return m;}
 function beginFrame(s){if(mode!=='legacy'&&api.active(s)){frames.set(s,{map:s.map,view:null,peers:null});if(mode==='flow')closePeers(s);}}
 function closePeers(s){const f=frames.get(s);if(!f||f.map!==s.map)return [];if(!f.peers)f.peers=(s.spritesE||[]).filter(e=>eligible(s,e)&&!(e.charStop>0||e.atingido>0)&&!states.get(e)?.routing&&Math.hypot(e.x-s.pc.x,e.y-s.pc.y)<=64).map(e=>({e,x:e.x,y:e.y}));return f.peers;}
 // Soft lateral avoidance near Lyra for direct pursuers. No solid enemy
 // tiles or extra speed budget. Committed BFS segments remain untouched.
 // Choose a side using pair positions (stable list order only for ties).
 function crowdVelocity(s,e,vx,vy){if(mode!=='flow'||Math.hypot(e.x-s.pc.x,e.y-s.pc.y)>64)return null;const peers=closePeers(s),i=peers.findIndex(p=>p.e===e);if(i<0||peers.length<2)return null;const p=peers[i];let dx=0,dy=0;
 for(let j=0;j<peers.length;j++){if(j===i)continue;const q=peers[j];let x=p.x-q.x,y=p.y-q.y,d=Math.hypot(x,y);if(d>=20)continue;const tx=s.pc.x-(p.x+q.x)/2,ty=s.pc.y-(p.y+q.y)/2;const lateral=Math.abs(tx)>=Math.abs(ty);const sign=Math.sign(lateral?y:x)||(i<j?1:-1);const force=e.vm*2*Math.max(0,1-d/20);if(lateral)dy+=sign*force;else dx+=sign*force;}

 if(Math.abs(dx)+Math.abs(dy)<eps)return null;const clamp=x=>Math.max(-e.vm,Math.min(e.vm,x));return {vx:clamp(vx+dx),vy:clamp(vy+dy)};}
 function view(s){let f=frames.get(s);if(!f||f.map!==s.map){f={map:s.map,view:null};frames.set(s,f);}const domain=api.domain?.(s)??null;if(!f.view||f.domain!==domain){f.view=api.snapshot(s);f.domain=domain;metrics(s).scans++;}return f.view;}
 // In a sealed arena only its members navigate: the closed gates are walls of the live terrain, whatever the shape of the room.
 function eligible(s,e){return mode!=='legacy'&&api.active(s)&&!s.paused&&!(s.theEnd>0)&&s.pc?.vidas>0&&e?.scene===s&&e.vidas>0&&e.props?.tipo==='npc'&&e.props.hostile!==false&&(!e.props.summoned||e.props.bmNecromancerSummon===true)&&!e.props.bmAbyssEnemy&&!e.props.bmProjectileGuard&&!e.props.bmMimic&&!e.props.bmPuzzleMimic&&!e.props.boss&&e!==s.boss&&e!==s.bruxa&&e.atravessa!=1&&e.ortogonal==0&&e.imagem==='monster'&&['0,0','0,1','1,0','1,1','2,0'].includes(`${e.imgX},${e.imgY}`)&&e.comportar?._bmAdventurePursuitTarget===s.pc&&!s.toRemove?.includes(e)&&!api.arena?.(s,e)&&!!e.provocou&&Number.isFinite(e.vm)&&e.vm>0;}
 function forget(e){states.delete(e);}
 // In a sealed arena a clear chase stays the native one, step and facing alike; the navigation only takes over while it goes around something.
 function plain(s,e){return !!api.sealed?.(s)&&!states.get(e)?.routing;}
 function facesMove(s,e){return eligible(s,e)&&!plain(s,e);}
 function walk(v,x,y){return v?.matrix[y]?.[x]===0;}
 function field(v,x,y){const w=v.columns,h=v.lines,n=w*h,d=new Int32Array(n);d.fill(-1);if(!walk(v,x,y))return d;const q=new Int32Array(n);let a=0,b=0;const k=y*w+x;d[k]=0;q[b++]=k;while(a<b){const i=q[a++],ix=i%w,iy=Math.floor(i/w);for(const [dx,dy] of directions){const nx=ix+dx,ny=iy+dy,j=ny*w+nx;if(walk(v,nx,ny)&&d[j]===-1){d[j]=d[i]+1;q[b++]=j;}}}return d;}
 function shared(s,v,x,y){let f=fields.get(v);if(!f||f.x!==x||f.y!==y){f={x,y,d:field(v,x,y)};fields.set(v,f);metrics(s).fields++;}return f.d;}
 // Conservative swept AABB check: native pursuit moves equally along each
 // non-aligned axis, then along the remaining axis. A rectangular envelope
 // for each segment may reject a safe diagonal, but never accepts a wall.
 function clearSegment(v,z,b,gx,gy){
  const x0=Math.floor((Math.min(b.x,gx)-b.w/2+eps)/z),x1=Math.floor((Math.max(b.x,gx)+b.w/2-eps)/z),y0=Math.floor((Math.min(b.y,gy)-b.h/2+eps)/z),y1=Math.floor((Math.max(b.y,gy)+b.h/2-eps)/z);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(!walk(v,x,y))return false;return true;
 }
 function directClear(v,z,b,e,p){const dx=p.x-e.x,dy=p.y-e.y,m=Math.min(Math.abs(dx),Math.abs(dy)),mx=b.x+Math.sign(dx)*m,my=b.y+Math.sign(dy)*m;return clearSegment(v,z,b,mx,my)&&clearSegment(v,z,{...b,x:mx,y:my},b.x+dx,b.y+dy);}
 // Cell pursuers aim at: over a narrowed abyss Lyra's centre may be above a pit while she stands on the path (15H.2.2).
 const lyraCell=(s,z)=>(typeof BMAbyss!=='undefined'&&BMAbyss.standingCell?.(s.pc,s.map))||{x:Math.floor(s.pc.x/z),y:Math.floor(s.pc.y/z)};
 function route(s,e,step,advance=false){const v=view(s),z=s.map.SIZE||32,b=api.box(e),x=Math.floor(b.x/z),y=Math.floor(b.y/z),{x:tx,y:ty}=lyraCell(s,z);if(!v||!walk(v,x,y)||!walk(v,tx,ty))return null;if(x===tx&&y===ty)return 'direct';
  // A 12x12 body fits tile centres; never guess clearance for larger/custom bodies.
  if(!(b.w>0&&b.h>0&&b.w<=z*.5&&b.h<=z*.5))return null;
  let score,here;if(mode==='flow'){const d=shared(s,v,tx,ty);score=(cx,cy)=>d[cy*v.columns+cx];here=score(x,y);if(here<0)return null;if(directClear(v,z,b,e,s.pc))return 'direct';}else{score=(cx,cy)=>Math.abs(cx-tx)+Math.abs(cy-ty);here=score(x,y);}
  const cx=(x+.5)*z,cy=(y+.5)*z;let gx=cx,gy=cy;
  // Align to current centre before entering a cardinal neighbour; do not cut corners.
  if(advance||Math.abs(cx-b.x)<eps&&Math.abs(cy-b.y)<eps){const next=directions.map(([dx,dy])=>[x+dx,y+dy]).filter(([nx,ny])=>walk(v,nx,ny)&&score(nx,ny)>=0&&score(nx,ny)<here).sort((a,b)=>score(...a)-score(...b))[0];if(!next)return null;const nx=(next[0]+.5)*z,ny=(next[1]+.5)*z;if(!advance||clearSegment(v,z,b,nx,ny)){gx=nx;gy=ny;}}
  return {vx:Math.sign(gx-b.x)*Math.min(e.vm,Math.abs(gx-b.x)/step),vy:Math.sign(gy-b.y)*Math.min(e.vm,Math.abs(gy-b.y)/step),gx,gy};
 }
 // Instantaneous cardinal turns remain responsive. Native pursuit uses the
 // sign of both deltas, so tiny alignment overshoots can alternate one axis
 // even during sustained lateral travel. Filter resolved velocity only when
 // both components are comparable; use actual signs for the chosen facing.
 function moveFacing(e,step,combatDt,t){
  const x=e.x,y=e.y,result=e.mover(step,combatDt),dx=e.x-x,dy=e.y-y;
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.max(Math.abs(dx),Math.abs(dy))<=eps){t.facing=null;return result;}
  const ax=Math.abs(dx),ay=Math.abs(dy),horizontal=e.direcao===1||e.direcao===2;
  const vx=dx/step,vy=dy/step,old=t.facing,alpha=1-Math.exp(-step/.06);
  const diagonal=ax<=ay*1.1&&ay<=ax*1.1;
  const f=diagonal&&old?{x:old.x+(vx-old.x)*alpha,y:old.y+(vy-old.y)*alpha}:{x:vx,y:vy};t.facing=f;
  let useX=ax>ay*1.1||(diagonal&&horizontal);
  if(diagonal){
   const fx=Math.abs(f.x),fy=Math.abs(f.y);
   if(fx>fy*1.1&&Math.sign(f.x)===Math.sign(dx))useX=true;
   else if(fy>fx*1.1&&Math.sign(f.y)===Math.sign(dy))useX=false;
  }
  e.direcao=useX?(dx<0?1:2):(dy<0?3:0);
  return result;
 }
 function move(s,e,step,combatDt){if(!eligible(s,e)){forget(e);return e.mover(step,combatDt);}if(!(step>0)||!Number.isFinite(step)||e.charStop>0||e.atingido>0){const prior=states.get(e);if(prior)prior.facing=null;return e.mover(step,combatDt);}
  let t=states.get(e);if(!t||t.map!==s.map||t.run!==s._bmAdventure){t={map:s.map,run:s._bmAdventure,stuck:0,routing:false,waypoint:null};states.set(e,t);}
  const b=api.box(e),p=api.box(s.pc),close=Math.abs(b.x-p.x)<=(b.w+p.w)/2+1&&Math.abs(b.y-p.y)<=(b.h+p.h)/2+1;
  if(close){t.routing=false;t.stuck=0;t.waypoint=null;}
  const nativeX=e.vx,nativeY=e.vy;
  if(t.routing){let r;
   // Finish the same cardinal segment before choosing another one. Without this,
   // a sprite would turn back to the old tile centre on the next frame.
   const v=view(s),z=s.map.SIZE||32,{x:tx,y:ty}=lyraCell(s,z),cx=Math.floor(b.x/z),cy=Math.floor(b.y/z),q=t.waypoint;
   const reached=!!(mode==='flow'&&q&&t.reached&&cx===Math.floor(q.x/z)&&cy===Math.floor(q.y/z));
   if(!walk(v,tx,ty))r=null;
   else if(cx===tx&&cy===ty)r='direct';
   else if(mode==='flow'&&q&&!reached&&(Math.abs(q.x-b.x)>eps||Math.abs(q.y-b.y)>eps)&&(q.view===v||clearSegment(v,z,b,q.x,q.y))){
    // Commit to a reachable waypoint even when Lyra changes tiles. Refresh
    // the target at the next waypoint; only abandon early for a clear direct
    // approach or invalid terrain. No centering back-and-forth on target moves.
    if((q.tx!==tx||q.ty!==ty||q.view!==v)&&directClear(v,z,b,e,s.pc))r='direct';
    else r={gx:q.x,gy:q.y,vx:Math.sign(q.x-b.x)*Math.min(e.vm,Math.abs(q.x-b.x)/step),vy:Math.sign(q.y-b.y)*Math.min(e.vm,Math.abs(q.y-b.y)/step)};
   }
   else if(mode==='local'&&q&&q.view===v&&q.tx===tx&&q.ty===ty&&walk(v,Math.floor(q.x/z),Math.floor(q.y/z))&&(Math.abs(q.x-b.x)>eps||Math.abs(q.y-b.y)>eps))r={gx:q.x,gy:q.y,vx:Math.sign(q.x-b.x)*Math.min(e.vm,Math.abs(q.x-b.x)/step),vy:Math.sign(q.y-b.y)*Math.min(e.vm,Math.abs(q.y-b.y)/step)};
   else r=route(s,e,step,reached);
   if(r==='direct'){t.routing=false;t.stuck=0;t.waypoint=null;}
   else {const m=metrics(s);if(r){t.waypoint={x:r.gx,y:r.gy,view:v,tx,ty};t.reached=false;e.vx=r.vx;e.vy=r.vy;t.heading=(Math.abs(r.vx)>eps)!==(Math.abs(r.vy)>eps)?{x:Math.sign(Math.abs(r.vx)>eps?r.vx:0),y:Math.sign(Math.abs(r.vy)>eps?r.vy:0)}:null;m.detourSteps++;}else{t.waypoint=null;e.vx=e.vy=0;m.noRouteSteps++;}const ox=e.x,oy=e.y;try{return moveFacing(e,step,combatDt,t);}finally{e.vx=nativeX;e.vy=nativeY;if(r){const now=api.box(e);t.reached=Math.abs(now.x-r.gx)<eps&&Math.abs(now.y-r.gy)<eps;if(!t.reached&&Math.hypot(e.x-ox,e.y-oy)<eps)t.waypoint=null;}}}
  }
  const ox=e.x,oy=e.y,expected=Math.hypot(nativeX||0,nativeY||0)*step;const native=plain(s,e),proposed=native?null:crowdVelocity(s,e,nativeX||0,nativeY||0);const steer=proposed&&directClear(view(s),s.map.SIZE||32,b,e,s.pc)?proposed:null;let result;try{if(steer){e.vx=steer.vx;e.vy=steer.vy;}result=native?e.mover(step,combatDt):moveFacing(e,step,combatDt,t);}finally{e.vx=nativeX;e.vy=nativeY;}
  if(steer&&Math.hypot(e.x-ox,e.y-oy)>eps){t.stuck=0;return result;}
  if(!close&&expected>eps&&Math.hypot(s.pc.x-ox,s.pc.y-oy)-Math.hypot(s.pc.x-e.x,s.pc.y-e.y)<expected*.25){t.stuck+=step;if(t.stuck>=delay){t.routing=true;t.stuck=0;metrics(s).blocks++;}}else t.stuck=0;
  return result;
 }
 // Shared cardinal detour: the native separation tie-break must use the
 // committed segment, not the restored direct pursuit velocity. The first
 // sprite in the native pair order leads; the second yields behind it.
 function crowdAxis(s,a,b){
  if(mode!=='flow'||!eligible(s,a)||!eligible(s,b)||a.atingido>0||b.atingido>0||a.charStop>0||b.charStop>0)return null;
  const heading=e=>{const t=states.get(e);if(!t||!t.routing||!t.waypoint||t.map!==s.map||t.run!==s._bmAdventure)return null;const box=api.box(e),dx=t.waypoint.x-box.x,dy=t.waypoint.y-box.y;
   // Use the executed cardinal command when exactly at the end of a segment.
   if(Math.abs(dx)<=eps&&Math.abs(dy)<=eps)return t.heading||null;
   if(Math.abs(dx)>eps&&Math.abs(dy)>eps)return null;
   return {x:Math.sign(Math.abs(dx)>eps?dx:0),y:Math.sign(Math.abs(dy)>eps?dy:0)};};
  const x=heading(a),y=heading(b);if(!x||!y||x.x!==y.x||x.y!==y.y||Math.abs(x.x)+Math.abs(x.y)!==1)return null;
  return {x:-x.x||0,y:-x.y||0};
 }
 // 15D.3: straight-line movers (shield bearer) follow the same BFS field around walls.
 // Leaving the detour asks for a little more room than walking it (slack, in pixels): a line that only just
 // passes the corner closes again on the next step, and every change of heading costs the bearer a whole turn.
 const detours=new WeakMap(), slack=2;
 function lineClear(v,z,b,gx,gy){const dx=gx-b.x,dy=gy-b.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=0;i<=n;i++){const x=b.x+dx*i/n,y=b.y+dy*i/n;if(!clearSegment(v,z,{...b,x,y},x,y))return false;}return true;}
 // Offset to the furthest path cell reachable in a straight line, or null to chase directly.
 function detour(s,e){if(mode==='legacy'||!api.active(s)||!s.map||!s.pc)return null;
  const v=view(s),z=s.map.SIZE||32,b=api.box(e),p=api.box(s.pc);
  const {x:tx,y:ty}=lyraCell(s,z),old=detours.get(e),body=old?{...b,w:b.w+2*slack,h:b.h+2*slack}:b;let x=Math.floor(b.x/z),y=Math.floor(b.y/z),goal=null;
  if(!v||x===tx&&y===ty||lineClear(v,z,body,p.x,p.y)){detours.delete(e);return null;}
  const to=g=>({dx:g.x-b.x,dy:g.y-b.y}),far=g=>Math.abs(g.x-b.x)>eps||Math.abs(g.y-b.y)>eps;
  const d=shared(s,v,tx,ty),at=(x,y)=>walk(v,x,y)?d[y*v.columns+x]:-1;
  if(at(x,y)<0){detours.delete(e);return null;}
  // Keep the chosen point until reached, also when Lyra changes cells, while it is still on a shortest way to her.
  if(old&&old.view===v&&far(old)&&lineClear(v,z,b,old.x,old.y)){const ox=Math.floor(old.x/z),oy=Math.floor(old.y/z);
   if(old.tx===tx&&old.ty===ty||at(ox,oy)>=0&&at(x,y)-at(ox,oy)>=Math.max(1,Math.abs(ox-x)+Math.abs(oy-y))){old.tx=tx;old.ty=ty;return to(old);}}
  const centre=(cx,cy)=>({x:(cx+.5)*z,y:(cy+.5)*z}),own=centre(x,y);
  for(let here=at(x,y);here>0;here--){const next=directions.map(([dx,dy])=>[x+dx,y+dy]).find(([nx,ny])=>at(nx,ny)===here-1);if(!next)break;
   const c=centre(...next);if(!lineClear(v,z,b,c.x,c.y))break;goal=c;[x,y]=next;}
  if(!goal){if(!far(own))return null;goal=own;}
  detours.set(e,{...goal,view:v,tx,ty});return to(goal);
 }
/* How far this body goes in a straight line, up to max, before the floor of the chase ends. Who already stands where it does is left to the collision. */
 function reach(s,e,ux,uy,max){const v=view(s),z=s.map.SIZE||32,b=api.box(e);if(!v||!clearSegment(v,z,b,b.x,b.y))return max;
  let far=0;while(far<max){const d=Math.min(max,far+2),x=b.x+ux*d,y=b.y+uy*d;if(!clearSegment(v,z,{...b,x,y},x,y))break;far=d;}return far;}
 /* One hop towards Lyra, along one axis and never longer than max. The longer side leads, and the axis of the last hop (last) is kept until the other
  * side is a whole hop longer, so that the heading does not alternate. Around an obstacle it takes the cells of the shortest way, first lining up
  * with its own cell when a corner is in the way. Without a floor to gain it stays (distance 0), still facing her. busy: a landing spot to avoid. */
 function hop(s,e,max,last,busy=()=>false){const useful=8,b=api.box(e),p=api.box(s.pc),z=s.map.SIZE||32,v=view(s);
  const side=(x,y,d,gap=0)=>({x:x*(d<0?-1:1),y:y*(d<0?-1:1),n:Math.max(0,Math.abs(d)-gap)}),gx=(b.w+p.w)/2-1,gy=(b.h+p.h)/2-1,dx=p.x-b.x,dy=p.y-b.y;
  // It ends where the bodies touch: one pixel more, which the collision takes back.
  const h=side(1,0,dx,Math.abs(dy)<gy+1?gx:0),w=side(0,1,dy,Math.abs(dx)<gx+1?gy:0),far=Math.abs(dx)>=Math.abs(dy)?h:w;
  const kept=last?.x?h:last?.y?w:far,other=kept===h?w:h,order=(kept.n<useful&&other.n>kept.n||other.n>kept.n+max?[other,kept]:[kept,other]).filter(o=>o.n>1+eps);
  const face=Math.abs(dx)+Math.abs(dy)>eps?far:{x:last?.x||0,y:last?.x?0:last?.y||1},stay={x:face.x,y:face.y,distance:0},take=(o,n)=>({x:o.x,y:o.y,distance:Math.min(max,n)});
  const end=o=>({x:b.x+o.x*o.distance,y:b.y+o.y*o.distance}),clear=o=>{const q=end(o);return clearSegment(v,z,b,q.x,q.y);};
  const choose=list=>list.find(o=>{const q=end(o);return !busy(q.x,q.y);})??(list.length&&Math.hypot(p.x-b.x,p.y-b.y)>2*z?list[0]:null);
  if(mode!=='legacy'&&v){
   const corner=o=>o.x?{x:p.x,y:b.y}:{x:b.x,y:p.y},direct=order.filter(o=>{const q=corner(o);return clearSegment(v,z,b,q.x,q.y)&&clearSegment(v,z,{...b,...q},p.x,p.y);});
   if(direct.length)return choose(direct.map(o=>take(o,o.n)))??stay;
   const {x:tx,y:ty}=lyraCell(s,z),x=Math.floor(b.x/z),y=Math.floor(b.y/z),d=shared(s,v,tx,ty),at=(i,j)=>walk(v,i,j)?d[j*v.columns+i]:-1,here=at(x,y);
   if(here>0){const ox=(x+.5)*z-b.x,oy=(y+.5)*z-b.y,same=(i,j)=>last&&last.x===i&&last.y===j?0:i===far.x&&j===far.y?1:2;
    const ways=directions.filter(([i,j])=>at(x+i,y+j)===here-1).sort((a,c)=>same(...a)-same(...c)).map(([i,j])=>take({x:i,y:j},z+ox*i+oy*j));
    const open=ways.filter(clear);if(open.length)return choose(open)??stay;
    if(ways.length){const off=ways[0].x?side(0,1,oy):side(1,0,ox);if(off.n>eps)return take(off,off.n);}
    return stay;}}
  return choose(order.map(o=>take(o,reach(s,e,o.x,o.y,Math.min(max,o.n)))).filter(o=>o.distance>=z/2))??stay;}
 function diagnostics(s){const {run,...m}=metrics(s);return {mode,blockedDelay:delay,...m};}
 return Object.freeze({beginFrame,move,forget,diagnostics,field,eligible,facesMove,crowdAxis,detour,reach,hop});
});
