'use strict';
/* MirrorRoomPlanner: independent component; explicit dependencies. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.MirrorRoomPlanner = factory(root.MirrorGenerator, root.MirrorSolver);
})(globalThis, function({generate},solver) {
// Pure room adapter. Room inputs use WORLD tile coordinates, x horizontal/y vertical.
// No game mutation or reward/agent registration takes place in this stage.
const DIR=[[0,1],[-1,0],[1,0],[0,-1]];
const int=Number.isInteger, key=([x,y])=>`${x},${y}`;
function planRoom(room,{seed,level,maxAttempts=1000,maxStates=100000}={}){
 if(!room||typeof room!=='object'||!int(seed)||seed<0||seed>0xffffffff||!int(level)||level<1||level>4)throw Error('Sala, seed uint32 e nível 1–4 são obrigatórios');
 const reject=reason=>({status:'ineligible',reason,roomId:room.id??null,seed,level});
 if(room.role!=='aux'||room.hub!==false||room.occupied!==false)return reject('role-or-occupancy');
 const {x,y,width,height,entries,reward,rewardPixel}=room;
 if(![x,y,width,height].every(int)||width<5||height<5||width>10||height>10||x<1||y<1)return reject('room-dimensions');
 // Require explicit confirmation from future game adapter: entirely ordinary floor, rectangular, clear outside boundary except listed openings.
 if(room.geometryVerified!==true)return reject('unverified-room-geometry');
 if(!Array.isArray(entries)||!entries.length)return reject('missing-entries');
 const local=p=>[p.x-x+1,p.y-y+1],world=p=>[p[0]+x-1,p[1]+y-1],inside=([a,b])=>a>=1&&a<=width&&b>=1&&b<=height;
 const portals=[],openings=[];
 for(const e of entries){if(!e||![e.x,e.y,e.direction].every(int)||!DIR[e.direction])return reject('invalid-entry');const p=local(e),d=DIR[e.direction],q=[p[0]+d[0],p[1]+d[1]];if(!inside(p)||inside(q)||portals.some(v=>key(v)===key(p))||openings.some(v=>key(v)===key(q)))return reject('invalid-entry');portals.push(p);openings.push(q);}
 if(!reward||![reward.x,reward.y].every(int)||!inside(local(reward)))return reject('missing-or-invalid-reward');
 const r=local(reward);if(portals.some(p=>key(p)===key(r)))return reject('reward-on-entry');
 // Pixel coordinate relative to the outer boundary, not to the first floor tile.
 const exact=rewardPixel?[rewardPixel.x-(x-1)*32,rewardPixel.y-(y-1)*32]:null;
 if(exact&&(!exact.every(Number.isFinite)||exact[0]!== (width+2)*16||exact[1]!== (height+2)*16||Math.floor(exact[0]/32)!==r[0]||Math.floor(exact[1]/32)!==r[1]))return reject('invalid-reward-center');
 const result=generate(seed,'n'+level,{width:width+2,height:height+2,portals,openings,reward:r,rewardPixel:exact},{maxAttempts,maxStates});
 if(result.status!=='generated')return {...result,roomId:room.id??null,level};
 if(!solver.verify(result.layout,result.result))throw Error('Replay óptico inválido');
 const l=result.layout,translate=v=>[...world(v),...v.slice(2)];
 const worldLayout={origin:{x:x-1,y:y-1},width:l.width,height:l.height,emitters:l.emitters.map(translate),mirrors:l.mirrors.map(translate),receivers:l.receivers.map(translate),reward:[reward.x,reward.y],...(rewardPixel?{rewardPixel:[rewardPixel.x,rewardPixel.y]}:{})};
 const blocked=new Set(openings.map(key));if([...l.emitters,...l.receivers].some(v=>blocked.has(key(v))))throw Error('Objeto ocupa passagem');
 return {...result,roomId:room.id??null,level,worldLayout,entryTiles:entries.map(e=>[e.x,e.y]),status:'planned'};
}
return {planRoom};
});
