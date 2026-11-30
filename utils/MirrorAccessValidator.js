'use strict';
/* MirrorAccessValidator: independent component; explicit dependencies. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.MirrorAccessValidator = factory(root.MirrorSolver, CollisionSystem);
})(globalThis, function(solver,C) {
// Conservative, static geometric certificate for the 13x10 lab. Native sword fallback, not pixel masks.
const D=[[0,1],[-1,0],[1,0],[0,-1]],STEP=4, HALF=6;
const pos=([x,y])=>[x*32+16,y*32+16],key=(x,y)=>`${x},${y}`,overlap=(x,y,a,b,h)=>Math.abs(x-a)<h&&Math.abs(y-b)<h;
function analyzeAccess(raw,result,room){const portals=room.portals.map(pos);const l=solver.normalize(raw),ms=l.mirrors.map(pos),W=l.width*32,H=l.height*32;
 const map={SIZE:32,COLUMNS:l.width,LINES:l.height,cells:Array.from({length:l.width},(_,x)=>Array.from({length:l.height},(_,y)=>({tipo:x===0||y===0||x===l.width-1||y===l.height-1?9:-1})))};
 function clear(x,y){if(x-HALF<32||y-HALF<32||x+HALF>W-32||y+HALF>H-32)return false;return !ms.some(([a,b])=>overlap(x,y,a,b,17));}
 const nodes=new Map();for(let x=40;x<=W-40;x+=STEP)for(let y=40;y<=H-40;y+=STEP)if(clear(x,y))nodes.set(key(x,y),[x,y]);
 if(!nodes.size)return {ok:false,reason:'no-walkable-floor'};
 const nearest=(p,filter=()=>true)=>[...nodes.values()].filter(filter).sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1]))[0];
 const entry=portals[0];if(!entry||!nodes.has(key(...entry)))return {ok:false,reason:'blocked-entry'};
 function bfs(start){const q=[start],parent=new Map([[key(...start),null]]);for(let i=0;i<q.length;i++){const p=q[i];for(let [dx,dy] of D){const n=[p[0]+dx*STEP,p[1]+dy*STEP],k=key(...n);if(parent.has(k)||!nodes.has(k))continue;
 // Test the full movement using the native tile collision and midpoint obstacle clearance.
 const s={x:p[0],y:p[1],w:12,h:12,atravessa:0};if(Math.abs(C.axis(s,map,(dx||dy)*STEP,dx?'x':'y'))!==STEP||!clear((p[0]+n[0])/2,(p[1]+n[1])/2))continue;parent.set(k,p);q.push(n);}}return {q,parent};}
 const component=bfs(entry);if(component.q.length!==nodes.size)return {ok:false,reason:'disconnected-floor'};
 const poses=ms.map(([x,y],i)=>{const a=[];for(let d=0;d<4;d++)for(let offset of [20,24,28])for(let cross of [0,-4,4]){const [dx,dy]=D[d],p=[x-dx*offset+dy*cross,y-dy*offset+dx*cross];if(!component.parent.has(key(...p)))continue;const pc={x:p[0],y:p[1],w:12,h:12},s={pc,direcao:d,w:12,h:12,scene:{assets:{img:()=>({complete:true,naturalWidth:48,naturalHeight:48})}}};const saved=C.frameMask;C.frameMask=()=>null;try{C.swordPose(s);}finally{C.frameMask=saved;}
 const hit=ms.map(([a,b],j)=>s._swordBlade?.some(r=>C.overlaps(r,{x:a,y:b,w:22,h:22},false))?j:-1).filter(j=>j>=0);if(hit.length===1&&hit[0]===i)a.push({p,d});}return a;});
 if(poses.some(p=>!p.length))return {ok:false,reason:'unreachable-mirror'};
 const portalApproaches=portals;if(portalApproaches.some(p=>!component.parent.has(key(...p))))return {ok:false,reason:'unreachable-portal'};
 const reward=[];for(let y=1;y<l.height-1;y++)for(let x=1;x<l.width-1;x++){const p=room.rewardPixel||pos([x,y]);if(room.reward&&(room.reward[0]!==x||room.reward[1]!==y))continue;if([...ms,...l.receivers.map(pos),...l.emitters.map(pos),...portals].some(([a,b])=>overlap(...p,a,b,24)))continue;if(component.parent.has(key(...p)))reward.push({p,x,y,dist:(p[0]-W/2)**2+(p[1]-H/2)**2});}reward.sort((a,b)=>a.dist-b.dist||a.y-b.y||a.x-b.x);if(!reward.length)return {ok:false,reason:'unreachable-reward'};
 const c=solver.compile(l);function segments(o){const out=[];for(let i=0;i<l.emitters.length;i++){let p=pos(l.emitters[i]),d=l.emitters[i][2],stopped=false;const t=c.trace(o,i);for(const v of t.path){const q=pos([v.x,v.y]);out.push([p,q]);p=q;if(v.kind==='receiver'||v.outgoing===null){stopped=true;break;}d=v.outgoing;}if(!stopped){const [dx,dy]=D[d];out.push([p,[dx===1?W:dx===-1?0:p[0],dy===1?H:dy===-1?0:p[1]]]);}}return out;}
 // Spatial risk envelope: expanded centerline by projectile half width + assumed player half width.
 function exposed(p,segs){return segs.some(([a,b])=>p[0]>=Math.min(a[0],b[0])-12&&p[0]<=Math.max(a[0],b[0])+12&&p[1]>=Math.min(a[1],b[1])-12&&p[1]<=Math.max(a[1],b[1])+12);}
 let current=entry,walkPx=0,exposedPx=0,exposedAttacks=0;const actions=[];for(let i=1;i<result.steps.length;i++){const step=result.steps[i],segs=[...segments(result.steps[i-1].orientations),...segments(step.orientations)],search=bfs(current);let best=null;for(const pose of poses[step.rotate]){const trail=[];let p=pose.p;while(p){trail.push(p);p=search.parent.get(key(...p));}trail.reverse();const risk=trail.slice(1).filter(p=>exposed(p,segs)).length*STEP,standing=exposed(pose.p,segs),distance=(trail.length-1)*STEP,cost=distance+3*risk+Number(standing)*1000;if(!best||cost<best.cost)best={...pose,trail,distance,risk,standing,cost};}if(!best)return {ok:false,reason:'unreachable-action'};walkPx+=best.distance;exposedPx+=best.risk;exposedAttacks+=Number(best.standing);current=best.p;actions.push({mirror:step.rotate,position:best.p,direction:best.d,walkPx:best.distance,exposedPx:best.risk,exposedAttack:best.standing,trail:best.trail});}
 return {ok:true,model:'static 4px grid, 12x12 player, 22px mirror, entry tile centres, reserved mirror-free entrance neighbourhood, native fallback sword',entry,reachableNodes:component.q.length,mirrorPoses:poses.map(a=>a.length),portalApproaches,reward:reward[0].p,walkPx,exposedPx,exposedAttacks,actions};}
return {analyzeAccess};
});
