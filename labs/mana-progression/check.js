/* Conference of the mana progression (15K.7.4E.1B): the game starts as always and Lyra receives, by the real functions, what the address asks.
 * ?nivel=5&magia=10&mana=20&pocoes=3&itens=bracelet-mage.0,sword-enchanted.3 — skills: bmAdventureSkills. Used by mana-progression-check.html and by the tests. */
(function(root){'use strict';
function apply(s,search=root.location.search){const q=new URLSearchParams(search),G=root.BMAdventureProgression,A=root.BMAdventureAttributePreview,E=root.BMAdventureEquipment,I=root.BMAdventureConsumables,L=root.BMAdventureLavaRuntime,int=k=>Math.max(0,Math.trunc(Number(q.get(k)))||0);
 if(!['nivel','magia','mana','pocoes','itens'].some(k=>q.has(k)))return;
 root.BMAdventureAionRuntime?.disqualify(s,'conferência');
 for(const level=Math.min(30,int('nivel'));G.snapshot(s).level<level;)G.grant(s,G.snapshot(s).nextXp-G.snapshot(s).xp);
 for(let i=int('magia');i>0&&A.allocate(s,'magicAttack');i--);
 for(const v of (q.get('itens')||'').split(',').filter(Boolean)){const [id,n]=v.split('.'),o={x:0,y:0,item:E.get(id,Number(n)||0)};root.BMAdventureLavaRuntime=Object.freeze({...L,offers:()=>[o]});try{E.replace(s,o);}finally{root.BMAdventureLavaRuntime=L;}}
 for(let i=0;i<int('pocoes');i++)s.inventory.collect(s,I.createPickup('mana-potion',0,0));
 const max=root.BMAdventureMana.syncCapacity(s).max;s.pc.vidas=s.pc.maxVidas;s.pc.mana=q.has('mana')?Math.min(max,int('mana')):max;}
function install(){const M=root.BMAdventureMode,then=f=>(s,...v)=>{const r=f(s,...v);apply(s);return r;};root.BMAdventureMode=Object.freeze({...M,start:then(M.start),restart:then(M.restart)});}
root.BMManaCheck={apply,install};})(globalThis);
