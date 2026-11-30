'use strict';
/* MirrorSolver: independent component; explicit dependencies. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.MirrorSolver = factory(root.MirrorOptics);
})(globalThis, function(runtime) {
// 3A: fixed-orientation, centered hostile projectiles; mirrors rotate only clockwise.
const DIR=[[0,1],[-1,0],[1,0],[0,-1]], Z=32, SPEED=140, MUZZLE=12, RECEIVER_REACH=16;
function normalize(raw){
 const {width=13,height=10,emitters,mirrors,receivers}=raw;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||width>64||height>64)throw Error('Dimensões inválidas (3..64)');
 if(!Array.isArray(emitters)||emitters.length<1||emitters.length>16||!Array.isArray(mirrors)||mirrors.length>10||!Array.isArray(receivers)||receivers.length<1||receivers.length>12)throw Error('Limites: 1..16 emissores, 0..10 espelhos, 1..12 receptores');
 const occupied=new Set(); const boundary=(x,y)=>x===0||x===width-1||y===0||y===height-1;
 function cell(v,n,kind){if(!Array.isArray(v)||v.length<n||!v.slice(0,n).every(Number.isInteger))throw Error('Coordenada inválida: '+kind); const [x,y]=v,k=x+','+y;if(x<0||x>=width||y<0||y>=height||occupied.has(k))throw Error('Posição inválida ou sobreposta: '+kind+' '+k);occupied.add(k);return [x,y];}
 const e=emitters.map(v=>{const [x,y]=cell(v,3,'emissor'),d=v[2],step=DIR[d];if(!boundary(x,y)||!step||boundary(x+step[0],y+step[1])||x+step[0]<0||x+step[0]>=width||y+step[1]<0||y+step[1]>=height)throw Error('Emissor deve apontar para o interior a partir de uma parede não-canto');return [x,y,d];});
 const m=mirrors.map(v=>{const [x,y]=cell(v,3,'espelho');if(boundary(x,y)||!DIR[v[2]])throw Error('Espelho inválido');return [x,y,v[2]];});
 const r=receivers.map(v=>{const [x,y]=cell(v,2,'receptor');if(!boundary(x,y))throw Error('Receptor deve estar na parede');return [x,y];});
 return {width,height,emitters:e,mirrors:m,receivers:r};
}
function compile(raw){const l=normalize(raw),m=new Map(l.mirrors.map(([x,y],i)=>[x+','+y,i])),r=new Map(l.receivers.map(([x,y],i)=>[x+','+y,i]));
 function trace(orientations,emitterIndex){if(orientations.length!==l.mirrors.length||orientations.some(o=>!Number.isInteger(o)||o<0||o>3))throw Error('Orientações inválidas');let [x,y,d]=l.emitters[emitterIndex],distance=-MUZZLE,reflections=0;const path=[],seen=new Set();
  const finish=(reason,receiver=null)=>({reason,receiver,reflections,path});
  while(true){x+=DIR[d][0];y+=DIR[d][1];distance+=Z;const key=x+','+y;if(x<0||x>=l.width||y<0||y>=l.height)return finish(distance-Z/2>SPEED*runtime.LIMIT.age?'limit':'exit');
   if(r.has(key)){if(distance-RECEIVER_REACH>SPEED*runtime.LIMIT.age)return finish('limit');const i=r.get(key);path.push({kind:'receiver',index:i,x,y,d});return finish('receiver',i);}
   if(distance>SPEED*runtime.LIMIT.age)return finish('limit');
   if(m.has(key)){const i=m.get(key),out=runtime.reflected(orientations[i],d);path.push({kind:'mirror',index:i,x,y,incoming:d,outgoing:out});if(out===null)return finish('absorb');const k=i+':'+out;if(seen.has(k))return finish('cycle');if(reflections>=runtime.LIMIT.reflections)return finish('limit');seen.add(k);reflections++;d=out;}
  }
 }
 function evaluate(o){let mask=0;const traces=l.emitters.map((_,i)=>trace(o,i));for(const t of traces)if(t.receiver!==null)mask|=1<<t.receiver;return {mask,traces};}
 return {layout:l,trace,evaluate};
}
function solve(raw,{maxStates=200000}={}){if(!Number.isInteger(maxStates)||maxStates<1||maxStates>1000000)throw Error('maxStates inválido');const c=compile(raw),l=c.layout,full=(1<<l.receivers.length)-1,initial=l.mirrors.map(m=>m[2]),cache=new Map();
 function mask(o){const k=o.join('');if(!cache.has(k))cache.set(k,c.evaluate(o).mask);return cache.get(k);}
 function key(o,m){return o.join('')+':'+m;}
 const startMask=mask(initial),start={o:initial,m:startMask,parent:-1,action:null,depth:0},queue=[start],seen=new Set([key(initial,startMask)]);let truncated=false;
 for(let head=0;head<queue.length;head++){const s=queue[head];if(s.m===full){const steps=[];for(let i=head;i>=0;i=queue[i].parent){const v=queue[i];steps.push({rotate:v.action,orientations:v.o,activeMask:v.m,...c.evaluate(v.o)});}steps.reverse();return {status:'solved',rotations:s.depth,states:queue.length,expanded:head+1,configurations:cache.size,steps};}
  for(let i=0;i<s.o.length;i++){const o=s.o.slice();o[i]=(o[i]+1)%4;const m=s.m|mask(o),k=key(o,m);if(seen.has(k))continue;if(queue.length>=maxStates){truncated=true;continue;}seen.add(k);queue.push({o,m,parent:head,action:i,depth:s.depth+1});}
 }
 return {status:truncated?'limit':'unsolvable',rotations:null,states:queue.length,expanded:queue.length,configurations:cache.size,steps:[]};
}
function verify(raw,result){if(result.status!=='solved'||!Array.isArray(result.steps)||!result.steps.length)return false;const c=compile(raw),l=c.layout;let o=l.mirrors.map(m=>m[2]),active=0;
 for(let i=0;i<result.steps.length;i++){const s=result.steps[i];if(i===0){if(s.rotate!==null)return false;}else{if(!Number.isInteger(s.rotate)||s.rotate<0||s.rotate>=o.length)return false;o=o.slice();o[s.rotate]=(o[s.rotate]+1)%4;}active|=c.evaluate(o).mask;if(JSON.stringify(o)!==JSON.stringify(s.orientations)||active!==s.activeMask)return false;}
 return active===(1<<l.receivers.length)-1&&result.rotations===result.steps.length-1;
}
return {normalize,compile,solve,verify};
});
