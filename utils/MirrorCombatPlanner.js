'use strict';
/* MirrorCombatPlanner: independent component; explicit dependencies. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.MirrorCombatPlanner = factory();
})(globalThis, function() {
// Deterministic placement on native floor. Combat is complementary, never a guardian/drop.
const pools={2:['diabinho','caveira'],3:['diabinho','caveira','morcego'],4:['diabinho','caveira','morcego','ogro']};
function planCombat(descriptor,world,level,seed){
 if(level===1)return [];
 if(!pools[level])throw Error('Nível de combate inválido');
 const wanted=level===2?1:2,z=32,center=([x,y])=>[(x+.5)*z,(y+.5)*z],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const entry=descriptor.entries.map(e=>center([e.x,e.y])),reward=world.rewardPixel||center(world.reward),objects=[...world.mirrors,...world.emitters,...world.receivers].map(center);
 let state=(seed^0x84f2a531)>>>0;const rand=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^(state>>>15),1|state);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
 const candidates=[];for(let x=descriptor.x;x<descriptor.x+descriptor.width;x++)for(let y=descriptor.y;y<descriptor.y+descriptor.height;y++){
  const p=center([x,y]),fromEntry=Math.min(...entry.map(e=>dist(e,p)));
  if(fromEntry<64||dist(reward,p)<48||objects.some(o=>dist(o,p)<32))continue;
  candidates.push({x,y,p,score:fromEntry+rand()*48});
 }
 candidates.sort((a,b)=>b.score-a.score||a.x-b.x||a.y-b.y);
 const chosen=[];for(const c of candidates){if(chosen.every(v=>dist(center([v.x,v.y]),c.p)>=64)){chosen.push({x:c.x,y:c.y,type:pools[level][Math.floor(rand()*pools[level].length)]});if(chosen.length===wanted)break;}}
 // Do not downgrade the requested combat count or overlap the puzzle on tight rooms.
 return chosen.length===wanted?chosen:null;
}
return {planCombat};
});
