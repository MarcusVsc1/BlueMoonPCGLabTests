/* BM_BALTHOR_V1 — the course of the fight of Balthor: blades, one tower at a time, Collapse, residual discharge, opening, Great Yawn and second
 * phase. In seconds and pixels of the map, with no canvas, sprite, sound or page: whoever uses it says where Lyra is and how she is hurt,
 * and receives events. Same generator and same steps, same fight. Every number is in the catalog (BMAdventureBossCatalog, balthor). */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBalthorArena'):root.BMAdventureBalthorArena,common?require('./AdventureBalthorAttacks'):root.BMAdventureBalthorAttacks);if(common)module.exports=api;else root.BMAdventureBalthorBattle=api;})(globalThis,function(S,G){'use strict';
const {CUT}=G;
/* The numbers of the fight, from the entry of the boss. */
const rulesOf=boss=>({...boss.battle,hp:boss.attributes.hp,defense:boss.attributes.defense,damage:Object.freeze(Object.fromEntries(Object.entries(boss.attacks).map(([k,a])=>[k,a.damage])))});
/* lyra(): {x, y, box, free: she commands herself, structure: she stands on the pyramid}. hurt(kind) -> did it take effect. on(event, data).
 * flying(): blades still in the arena. */
function create({arena,rules,random,lyra,hurt=()=>false,on=()=>{},flying=()=>0}){
 const K=rules,b={state:'dormindo',t:0,phase:1,yawned:false,hp:K.hp,towers:[],collapse:null,links:[],/* the sequence of the cycle: one thing at a time */order:[],used:0,current:-1,fired:[],stage:null,rest:0,thrown:false,cycles:0,wind:false,struckByYawn:false,due:false,since:0,volley:null};
 const set=(state,over=0)=>{b.state=state;b.t=over;b.wind=false;if(state!=='ciclo'){b.volley=null;b.stage=null;b.rest=0;}on('estado',{state});};
 const tower=(i,state)=>{b.towers[i]={state,t:0,gun:null,next:0};},states=()=>b.towers.map(t=>t.state),all=s=>b.towers.every(t=>t.state===s),left=()=>[0,1,2,3].filter(i=>b.towers[i].state!=='dissipada');
 const reset=()=>{for(let i=0;i<4;i++)tower(i,'inativa');b.links=[];b.collapse=null;b.order=[];b.used=0;b.current=-1;b.fired=[];b.thrown=false;};reset();
 const vulnerable=()=>b.state==='aberta'&&b.hp>0;
 /* Burst: prepare (aim, then fixed) while the tower is energised, and fire. The angle is written once. */
 const gun=over=>({phase:'mira',t:over,angle:null,locked:false,len:0});
 const aim=(i,g)=>{const c=arena.towers[i].core,p=lyra();g.angle=Math.atan2(p.y-c.y,p.x-c.x);};
 function shoot(i,dt){const g=b.towers[i].gun;if(!g)return;const before=g.t;g.t+=dt;
  if(g.phase==='mira'){if(!g.locked){if(g.t<K.mira)aim(i,g);else{if(before<K.mira||g.angle===null)aim(i,g);g.locked=true;g.len=G.ray(arena.towers[i].core,g.angle);on('mira',{i,angle:g.angle});}}
   if(g.t>=K.preparo){g.phase='fogo';g.t-=K.preparo;b.towers[i].state='energizada';b.towers[i].t=g.t;b.fired.push(i);on('energizada',{i});on('rajada',{i,angle:g.angle});wire(i);}}
  if(g.phase==='fogo'&&g.t>=K.rajada){b.towers[i].gun=null;on('silencio',{i});pause(g.t-K.rajada);}}
 function wire(i){if(b.phase<2)return;for(const j of left())if(j!==i&&!b.links.some(l=>l.a===Math.min(i,j)&&l.b===Math.max(i,j)))b.links.push({a:Math.min(i,j),b:Math.max(i,j),from:i,t:0});if(b.links.some(l=>l.from===i&&l.t===0))on('ligacao',{i});}
 /* ---- sequence ---- the blades alone, rest; tower, rest, tower... Nothing starts while the burst, the blades or the rest before it last. */
 function charge(i,over=0){tower(i,'energizando');b.towers[i].t=over;b.towers[i].gun=gun(over);b.current=i;b.stage='torre';on('energizar',{i});}
 function pause(over=0){b.stage='descanso';b.rest=K.descanso-over;b.current=-1;on('descanso');}
 function advance(over=0){b.rest=0;b.stage=null;if(!b.used&&!b.thrown&&volleyOf())return blades();if(b.used<4)return charge(b.order[b.used++],over);if(all('energizada'))collapse();else residual();}
 /* Blades open every cycle but the first of the fight, before any tower; more of them after the Great Yawn. */
 const volleyOf=()=>b.phase===2?K.lamina.segunda:b.cycles>1?K.lamina.quantas:0;
 function blades(){b.thrown=true;b.stage='giratorios';b.volley=K.lamina.preparo;on('lamina',{n:volleyOf()});}
 function volley(dt){if(b.volley!=null){if((b.volley-=dt)<=0){b.volley=null;throwBlades();}}else if(!flying()){on('livre');pause();}}
 /* From here on nothing stops it: the towers give all they have to Balthor, he shows the four beams, they turn and come back. */
 function collapse(){b.links=[];on('limpar');for(let i=0;i<4;i++)tower(i,'drenando');b.collapse={stage:'transferencia',dir:K.colapso.sentido||(random()<.5?1:-1),t:0};set('colapso');on('transferencia');}
 function turn(dt){const c=b.collapse,k=K.colapso,before=c.t;c.t+=dt;
  if(c.stage==='transferencia'){if(c.t>=k.transferencia){c.t-=k.transferencia;c.stage='aviso';for(let i=0;i<4;i++)tower(i,'descarregada');on('alerta',{dir:c.dir});}}
  else if(c.stage==='aviso'){if(c.t>=k.preparo){c.t-=k.preparo;c.stage='giro';on('colapso');}}
  else{const h=k.ida+k.pausa/2;if(before<h&&c.t>=h)on('inversao');if(c.t>=G.length(k)){const over=c.t-G.length(k);on('colapsofim');restore(over);}}}
 /* Each tower left shoots on its own, never two at the same instant. */
 function residual(){b.links=[];b.collapse=null;const l=left();l.forEach((i,n)=>{tower(i,'residual');b.towers[i].next=K.clarao+n*K.cadencia/l.length;});set('residual');on('residual');}
 function discharge(dt){for(let i=0;i<4;i++){const t=b.towers[i];if(t.state!=='residual'||(t.next-=dt)>0)continue;t.next+=K.cadencia;const o=arena.towers[i].core,p=lyra();on('tiro',{i,x:o.x,y:o.y,angle:Math.atan2(p.y-o.y,p.x-o.x),speed:K.tiro});}}
 /* Chance lost: nothing attacks and nothing can be cut while the energy leaves; then the four are new. */
 function restore(over=0){b.links=[];b.collapse=null;on('limpar');for(const i of left())if(b.towers[i].state!=='descarregada')tower(i,'apagando');set('reinicio',over);on('reinicio');}
 function open(){b.links=[];b.collapse=null;on('limpar');for(const t of b.towers)t.gun=null;set('abrindo');on('abrir');}
 function cycle(over=0){reset();b.cycles++;b.order=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(random()*(i+1));[b.order[i],b.order[j]]=[b.order[j],b.order[i]];}set('ciclo',over);on('ciclo',{n:b.cycles,order:[...b.order]});advance(over);}
 /* The window is over, by time or by the 40%: immune again at this very instant. */
 function close(){set('rampa');on('rampa');}
 /* No blow of the first phase takes him below this; the rest of it is lost. */
 const floor=()=>b.phase===1?Math.round(K.hp*K.bocejo.vida):0,threshold=()=>b.phase===1&&b.hp<=floor();
 /* The sword reached a tower. Only here does one stop being energised. */
 function cut(i){const t=b.towers[i];if(!CUT.includes(t.state)||!['ciclo','residual'].includes(b.state))return false;const during=t.gun?.phase==='fogo';tower(i,'dissipada');b.links=b.links.filter(l=>l.a!==i&&l.b!==i);on('dissipar',{i,during});
  if(all('dissipada')){open();return true;}
  if(during)pause();return true;}
 /* hp: life left after a blow that was already accepted. */
 function wounded(hp){if(['derrota','repouso'].includes(b.state))return;hp=Math.max(hp,floor());b.hp=hp;if(!(hp>0)){b.hp=0;b.links=[];b.collapse=null;on('limpar');for(let i=0;i<4;i++)tower(i,b.towers[i].state==='dissipada'?'dissipada':'inativa');b.fell=['aberta','rampa'].includes(b.state)/* the stairs stay for Lyra to go down */;set('derrota');on('derrota');return;}
  on('ferido');if(threshold()&&b.state==='aberta'){on('limiar');b.due=true;close();}}
 function strike(){const p=lyra();for(const d of G.dangers(b,K,arena))if(G.meets(d,p.box)&&hurt(d.kind,d))return;if(b.state==='sopro'&&!b.struckByYawn&&G.sheltered(arena,p.x,p.y)<0&&hurt('bocejo',{}))b.struckByYawn=true;}
 // A long frame never lets a beam jump over Lyra.
 function step(dt){if(b.state==='colapso'&&dt>1/50){step(dt/2);return step(dt/2);}if(!(dt>0))return;b.t+=dt;b.since+=dt;for(const t of b.towers)t.t+=dt;for(const l of b.links)l.t+=dt;const s=b.state;
  if(s==='ciclo'){
   if(b.stage==='torre')shoot(b.current,dt);else if(b.stage==='giratorios')volley(dt);else if(b.stage==='descanso'&&(b.rest-=dt)<=0)advance(-b.rest);}
  else if(s==='colapso')turn(dt);
  else if(s==='residual'){if(b.t>=K.residual){on('perdeu');restore(b.t-K.residual);}else discharge(dt);}
  else if(s==='reinicio'){if(b.t>=K.reinicio)cycle(b.t-K.reinicio);}
  else if(s==='abrindo'){if(b.t>=K.abrir){set('aberta',b.t-K.abrir);on('vulneravel');}}
  else if(s==='aberta'){const last=b.t-dt,to=K.janela;if(last<to-K.aviso&&b.t>=to-K.aviso)on('aviso');if(last<to-K.tremor&&b.t>=to-K.tremor)on('tremor');if(b.t>=to)close();}
  else if(s==='rampa'){if(b.t>=K.rampa){set('escorrega',b.t-K.rampa);on('escorrega');}}
  // The stairs wait for Lyra to be down and in command of herself.
  else if(s==='escorrega'){if(b.t>=.35&&!lyra().structure){set('fechando');on('fechar');}}
  else if(s==='fechando'){if(b.t>=K.fechar){reset();on('fechada');if(b.due&&!b.yawned)set('folego');else cycle(b.t-K.fechar);}}
  // Before the special: nothing runs until she commands herself again.
  else if(s==='folego'){if(!lyra().free)b.t=0;else if(b.t>=.5){set('fala');on('fala');}}
  else if(s==='inspira'){if(!b.wind&&b.t>=K.bocejo.preparo-K.bocejo.corrente){b.wind=true;on('corrente');}if(b.t>=K.bocejo.preparo){b.struckByYawn=false;set('sopro',b.t-K.bocejo.preparo);on('sopro');}}
  else if(s==='sopro'){if(b.t>=K.bocejo.sopro){set('virada',b.t-K.bocejo.sopro);b.phase=2;on('virada');}}
  else if(s==='virada'){if(b.t>=K.bocejo.virada)cycle(b.t-K.bocejo.virada);}
  strike();}
 function throwBlades(){const o={x:arena.pyramid.anchor.x,y:arena.pyramid.anchor.y-34},p=lyra(),a=Math.atan2(p.y-o.y,p.x-o.x),n=volleyOf();for(let k=0;k<n;k++)on('girar',{...o,angle:a+(k-(n-1)/2)*K.lamina.abertura,speed:K.lamina.velocidade});}
 // Asleep until something wakes him; awake, he waits for the end of the conversation (begin). The same for the words before the special (resume).
 const wake=()=>{if(b.state==='dormindo'){set('despertando');on('despertar');}},begin=()=>{if(['dormindo','despertando'].includes(b.state)){on('luta');cycle();}};
 function resume(){if(b.state!=='fala')return;b.yawned=true;b.due=false;set('inspira');on('inspira');}
 // Beaten, he goes back to sleep. Nothing leads out of this state.
 const sleep=()=>{if(b.state==='derrota'){set('repouso');on('repouso');}};
 return Object.assign(b,{K,set,tower,reset,cycle,charge,advance,pause,collapse_:collapse,residual_:residual,open,close,cut,wounded,floor,step,wake,begin,resume,sleep,wire,gun,volleyOf,vulnerable,states,left,threshold});}
return Object.freeze({create,rulesOf});});
