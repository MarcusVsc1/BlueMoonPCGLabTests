/* State and rules, independent of Scene, rendering and procedural generation. */
(function(root){'use strict';
const key=(x,y)=>`${x},${y}`;
function create(layout){
 const {w,h,groups,initialMask,walls,barriers,switches,terminals,mode}=layout;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>10||h>10||!Number.isInteger(groups)||groups<1||groups>3)throw Error('Invalid dimensions/groups');
 const full=(1<<groups)-1, validMask=m=>Number.isInteger(m)&&m>=0&&m<=full;
 if(!validMask(initialMask)||!['corner','path'].includes(mode)||terminals.length!==2)throw Error('Invalid mask/mode/terminals');
 const cells=new Set(),barrierMap=new Map(),check=p=>{if(!Array.isArray(p)||!Number.isInteger(p[0])||!Number.isInteger(p[1])||p[0]<0||p[0]>=w||p[1]<0||p[1]>=h)throw Error('Invalid cell '+p);const k=key(...p);if(cells.has(k))throw Error('Overlapping layout cell '+k);cells.add(k);return k;};
 const fixed=new Set(walls.map(check));for(const b of barriers){const k=check(b);if(!Number.isInteger(b[2])||b[2]<0||b[2]>=groups)throw Error('Invalid barrier group');barrierMap.set(k,b[2]);}
 for(const s of switches){check(s);if(!validMask(s[2])||!s[2])throw Error('Invalid switch mask');}terminals.forEach(check);
 const persistentPath=layout.persistentPath===true;if(persistentPath&&mode!=='path')throw Error('Persistent mode requires path');
 const reward=layout.explorationReward;let openCells=new Set();if(reward){check(reward.cell);if(!['heart','manaHeart'].includes(reward.type)||!Array.isArray(reward.openCells)||(!persistentPath&&!reward.openCells.length))throw Error('Invalid exploration reward');openCells=new Set(reward.openCells.map(p=>{const k=key(...p);if(!barrierMap.has(k))throw Error('Invalid permanent route cell');return k;}));}
 return {w,h,groups,persistentPath,initialMask,mask:initialMask,completed:false,primaryCompleted:false,rewardCollected:false,reward:reward?{cell:[...reward.cell],type:reward.type}:null,openCells,mode,fixed,barrierMap,barriers:barriers.map(b=>[...b]),switches:switches.map(s=>[...s]),terminals:terminals.map(t=>[...t]),actions:0};
}
function permanentlyOpen(s,b){return !s.persistentPath&&(s.completed||(s.primaryCompleted&&s.openCells.has(key(...b))));}
function blocked(s,x,y,mask=s.mask){return x<0||y<0||x>=s.w||y>=s.h||s.fixed.has(key(x,y))||(s.barrierMap.has(key(x,y))&&!permanentlyOpen(s,[x,y])&&!!(mask&(1<<s.barrierMap.get(key(x,y)))));}
function closing(s,next){return s.barriers.filter(b=>!permanentlyOpen(s,b)&&!(s.mask&(1<<b[2]))&&(next&(1<<b[2])));}
function change(s,next,occupied=()=>false){if(s.completed||closing(s,next).some(occupied))return false;s.mask=next;return true;}
function toggle(s,id,occupied){const sw=s.switches[id];if(!sw||!change(s,s.mask^sw[2],occupied))return false;s.actions++;return true;}
function reset(s,occupied){if((s.primaryCompleted&&!s.persistentPath)||!change(s,s.initialMask,occupied))return false;s.actions=0;return true;}
function finish(s){s.completed=true;s.mask=0;}
function complete(s){if(s.persistentPath||s.primaryCompleted||s.completed)return false;s.primaryCompleted=true;if(!s.reward||s.rewardCollected)finish(s);return true;}
function collectReward(s){if(!s.reward||s.rewardCollected)return false;s.rewardCollected=true;if(s.primaryCompleted&&!s.persistentPath)finish(s);return true;}
const api={create,blocked,closing,toggle,reset,complete,collectReward,permanentlyOpen};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleState=api;
})(typeof globalThis==='object'?globalThis:this);
