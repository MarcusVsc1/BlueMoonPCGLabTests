/* Erupção: seleção de alvos e impacto único; nenhuma mudança no relógio dos puzzles. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?()=>require('./AdventureCombat'):()=>root.BMAdventureCombat);if(common)module.exports=api;else root.BMAdventureEruption=api;})(globalThis,function(combat){
 'use strict';
 const config=Object.freeze({fps:20,frames:30,impactFrame:11,size:256});
 const EPS=1e-9;
 function create(scene,d){return {x:scene.pc.x,y:scene.pc.y,map:scene.map,definition:d,age:0,impacted:false};}
 // Segmento contra células sólidas (inclui cantos; buracos não bloqueiam magia aérea).
 function intersects(x,y,dx,dy,l,t,r,b){let lo=0,hi=1;for(const [p,v,a,z] of [[x,dx,l,r],[y,dy,t,b]]){if(Math.abs(v)<EPS){if(p<a||p>z)return false;continue;}const q=(a-p)/v,w=(z-p)/v;lo=Math.max(lo,Math.min(q,w));hi=Math.min(hi,Math.max(q,w));if(lo>hi+EPS)return false;}return true;}
 function clearLine(map,x,y,ex,ey){const z=map?.SIZE||32;if(!map?.cells||!Number.isFinite(z)||z<=0||![x,y,ex,ey].every(Number.isFinite))return false;const dx=ex-x,dy=ey-y;for(let i=Math.floor(Math.min(x,ex)/z);i<=Math.floor(Math.max(x,ex)/z);i++)for(let j=Math.floor(Math.min(y,ey)/z);j<=Math.floor(Math.max(y,ey)/z);j++){const tile=map.cells[i]?.[j],type=Number(tile?.tipo);if(tile&&Number.isFinite(type)&&([-1,8,9,15].includes(type)||type<6))continue;if(intersects(x,y,dx,dy,i*z,j*z,(i+1)*z,(j+1)*z))return false;}return true;}
 function eligible(scene,e,cast){return !(typeof CombatArena!=='undefined'&&CombatArena.suspended(scene,e))&&e?.props?.tipo==='npc'&&e.vidas>0&&!e._bmWitchHidden&&!e.props.bmMimic&&!e.props.bmPuzzleMimic&&!(e.imune>0)&&!scene.toRemove?.includes(e)&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&Math.hypot(e.x-cast.x,e.y-cast.y)<=cast.definition.radius&&clearLine(cast.map,cast.x,cast.y,e.x,e.y)&&(typeof CombatArena==='undefined'||CombatArena.canHit(scene,e,cast));}
 function advance(cast,dt){cast.age+=dt;}
 function done(cast){return cast.impacted&&cast.age+EPS>=config.frames/config.fps;}
 function impact(scene,cast,onDeath){if(!cast||cast.impacted||cast.age+EPS<config.impactFrame/config.fps||scene.map!==cast.map||!combat().active(scene)||scene.paused||!(scene.pc?.vidas>0)||typeof onDeath!=='function')return 0;
  cast.impacted=true;let hits=0;scene.assets?.play?.('explosion');
  for(const enemy of new Set(scene.spritesE||[])){if(!eligible(scene,enemy,cast))continue;const dealt=combat().eruptionHit(scene,enemy,cast.definition,cast);if(dealt>0){hits++;if(enemy.vidas===0)onDeath(enemy);}}
  return hits;
 }
 return Object.freeze({config,create,clearLine,eligible,advance,done,impact});
});
