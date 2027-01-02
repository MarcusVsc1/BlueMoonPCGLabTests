'use strict';
// 15M.3: os vinte equipamentos raros, suas penalidades, a recarga negativa, a comparação líquida e a economia.
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'../..'),vm=require('node:vm');
globalThis.location={search:''};
const E=require('../../model/AdventureEquipment'),A=require('../../model/AdventureAttributePreview'),M=require('../../model/AdventureAttributeMath'),UI=require('../../utils/AdventureEquipmentMenu'),Shop=require('../../model/AdventureAionShop'),Up=require('../../model/AdventureAionUpgrade');
// A tabela aprovada, escrita como o usuário a definiu. Um número só: penalidade, igual em todos os níveis.
const phys='physicalAttack',mag='magicAttack',def='physicalDefense',dex='attackSpeed',vel='movementSpeed',cd='cooldownReduction',mana='maxMana',hp='hp';
const table=[
 ['Espada de mitril','sword',{[phys]:[14,18,21,25]}],['Espada do esgrimista','sword',{[phys]:[10,13,15,18],[dex]:[16,20,24,28]}],['Lâmina astral','sword',{[phys]:[8,10,12,14],[mag]:[10,13,15,18]}],
 ['Armadura de mitril','body',{[def]:[4,5,6,7],[hp]:[5,6,8,9]}],['Colete do andarilho','body',{[hp]:[20,25,30,35],[vel]:[6,7,8,10]}],['Manto do arquimago','body',{[mana]:[15,19,23,26],[mag]:[5,6,8,9]}],
 ['Botas da ventania','boots',{[vel]:[17,20,24,28]}],['Grevas de mitril','boots',{[def]:[4,4,5,6],[vel]:[6,7,8,10]}],['Botas do assassino','boots',{[dex]:[13,16.25,19.5,22.75],[vel]:[8,10,12,14]}],
 ['Bracelete do berserker','bracelet',{[phys]:[7,9,11,12],[dex]:[6,7.5,9,10.5]}],['Bracelete da feitiçaria','bracelet',{[mag]:[7,9,11,12],[cd]:[6,7.5,9,10.5]}],['Bracelete da serenidade','bracelet',{[mana]:[15,19,23,26],[cd]:[7,8.75,10.5,12.25]}],
 ['Espada pesada','sword',{[phys]:[19,24,29,33],[vel]:-10}],['Espada do carrasco','sword',{[phys]:[17,21,26,30],[dex]:[8,10,12,14],[mag]:-10}],
 ['Armadura pesada','body',{[def]:[6,7,8,10],[hp]:[15,19,23,26],[vel]:-12}],['Manto da concentração','body',{[mag]:[9,11,14,16],[mana]:[20,25,30,35],[cd]:-15}],
 ['Grevas de chumbo','boots',{[def]:[6,7,8,9],[hp]:[10,13,15,18],[vel]:-8}],['Botas do frenesi','boots',{[dex]:[20,25,30,35],[vel]:[8,10,12,14],[cd]:-20}],
 ['Bracelete da força bruta','bracelet',{[phys]:[12,15,18,21],[mag]:-8}],['Bracelete da sobrecarga','bracelet',{[mag]:[12,15,18,21],[cd]:[8,10,12,14],[phys]:-8}]];
const rares=Object.keys(E.catalog).filter(id=>E.get(id).rarity==='rare'),named=n=>rares.find(id=>E.get(id).name===n);
assert.equal(rares.length,20);assert.equal(Object.keys(E.catalog).length,44);assert.equal(table.filter(([,,b])=>Object.values(b).some(v=>v<0)).length,8,'oito especializados');
for(const [name,slot,stats] of table)for(let level=0;level<4;level++){const i=E.get(named(name),level);assert.deepEqual([i.slot,i.rarity,i.level],[slot,'rare',level],name);assert.deepEqual(i.bonuses,Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,Array.isArray(v)?v[level]:v])),`${name} +${level}`);
 if(level)for(const [k,v] of Object.entries(i.bonuses)){const was=E.get(named(name),level-1).bonuses[k];assert(v<0?v===was:v>=was,`${name} +${level} ${k}`);}}
for(const slot of E.slots)assert.equal(rares.filter(id=>E.get(id).slot===slot).length,5,slot);

/* ---- atributos ---- */
const noop=()=>{},scene=()=>({_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,seed:'7',combatEnabled:true},pc:{vidas:105,maxVidas:105,mana:50,maxMana:50},w:860,h:640,assets:{img:()=>null}});
const values=s=>Object.fromEntries(A.snapshot(s).attributes.map(d=>[d.id,d.value]));
const offer=(...ids)=>{globalThis.location={search:'?bmAdventureEquipment='+ids.join(',')};};
const wear=(s,...list)=>{offer(...list);for(const o of E.available(s))assert(E.replace(s,o));};
{const s=scene(),heavy=named('Espada pesada'),armor=named('Armadura pesada'),lead=named('Grevas de chumbo');wear(s,heavy,armor,lead);assert.equal(values(s)[vel],70,'penalidades somam: −10 −12 −8');assert.equal(M.movement(135,70),94.5);}
{const s=scene();wear(s,named('Manto da concentração'),named('Botas do frenesi'));assert.equal(values(s)[cd],-35);assert(Math.abs(M.cooldown(2.5,values(s)[cd])-3.375)<1e-9);
 wear(s,named('Bracelete da sobrecarga')+'.3');assert.equal(values(s)[cd],-21,'um bônus abate a penalidade');}
{const s=scene();wear(s,named('Manto da concentração'));assert.equal(values(s)[cd],-15);assert(Math.abs(M.cooldown(2,values(s)[cd])-2.3)<1e-9,'−15% sem outros bônus: 15% a mais');}
// Ataque mágico do equipamento, a mais ou a menos, não mexe na Mana máxima.
{const s=scene();wear(s,named('Espada do carrasco'),named('Bracelete da força bruta'));assert.deepEqual([values(s)[mag],values(s)[mana]],[23-18,50]);wear(s,named('Lâmina astral')+'.3');assert.equal(values(s)[mana],50);}
// Nenhum conjunto do catálogo sai dos limites seguros, nem no primeiro nível.
{const by=k=>Object.keys(E.catalog).filter(id=>E.get(id).slot===k),low={};for(const d of M.definitions){let sum=0;for(const k of E.slots)sum+=Math.min(0,...by(k).map(id=>E.get(id).bonuses[d.id]??0));low[d.id]=d.base+sum;assert(d.base+sum>d.min,`${d.id}: ${d.base+sum}`);}assert.equal(low[vel],70);}

/* ---- comparação e menus ---- */
const draw=(s,fn)=>{const out=[];s.ctx=new Proxy({fillText(t){out.push([String(t),this.fillStyle]);},measureText:t=>({width:String(t).length*6})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});fn();return out;};
const RED='#ed9393',GREEN='#95cba7';
{const s=scene();wear(s,named('Espada pesada')+'.1');offer('sword-steel');const o=E.available(s)[0],cmp=E.compare(s,o);assert.deepEqual(cmp.changes.map(d=>[d.id,d.delta]),[[phys,11-24],[vel,10]],'tirar a penalidade é ganho');
 const t=draw(s,()=>assert(UI.draw(s,{offer:o,choice:1})));const red=t.filter(([,c])=>c===RED).map(([v])=>v);assert(red.includes('Velocidade −10%'),'penalidade em vermelho');assert(t.some(([v,c])=>v==='+10 p.p.'&&c===GREEN));assert(t.some(([v])=>v==='90% → 100%'));
 const rows=draw(s,()=>UI.rows(s.ctx,s,{row:0}));assert(rows.some(([v,c])=>v==='Velocidade −10%'&&c===RED)&&rows.some(([v,c])=>v==='Ataque físico +24'&&c===GREEN));}
// A comparação mais longa cabe acima do aviso e dos botões.
{const s=scene();wear(s,named('Armadura pesada'));offer(named('Manto da concentração'));const o=E.available(s)[0],ys=[];assert.equal(E.compare(s,o).changes.length,6);s.ctx=new Proxy({fillText(t,x,y){if(/\d%? → /.test(t))ys.push(y);},measureText:t=>({width:t.length*6})},{get:(c,k)=>k in c?c[k]:noop,set:(c,k,v)=>(c[k]=v,true)});UI.draw(s,{offer:o,choice:0});assert.equal(ys.length,6);assert(Math.max(...ys)<=440&&ys.every((y,i)=>!i||y-ys[i-1]>=15));}

/* ---- economia ---- */
assert.equal(Shop.PRICES.rare,100);assert.deepEqual([...Up.PRICES.rare],[30,60,90]);assert.deepEqual([Shop.PRICES.common,Shop.PRICES.uncommon,...Up.PRICES.common,...Up.PRICES.uncommon],[35,60,10,20,30,20,40,60],'o resto não muda');
for(let i=0;i<400;i++)assert.deepEqual(Shop.draw('s'+i,[]).map(o=>o.rarity),['common','common','uncommon'],'nenhum raro à venda depois da F1');
// No jogo: aprimorar sobe só os benefícios, e a magia espera mais com redução negativa.
{const c=require('../core/game-loader').createLoader(root,{preparation:'current'})(3,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmBoss=interlude&bmAionMemory=terceiro&bmAionShop=500,${named('Manto da concentração')},${named('Botas do frenesi')},${named('Espada do carrasco')}`);
 const r=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{const s=cena1,M=BMAdventureMode;M.start(s);BMTestOpenGate(s);M.stepPhase(s);const p=M.phaseStatus(s).portals[0];s.pc.x=p.x;s.pc.y=p.y;CollisionSystem.sync(s.pc,s.map);M.stepPhase(s);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);for(let i=0;i<80;i++)BMAdventureBossRuntime.step(s,1/60);
  const U=BMAdventureAionUpgrade,out={pace:BMAdventureCombat.magicPace(s),cooldown:BMAdventureCombat.magicCooldown(s,2),gold:BMAdventureMoney.balance(s),steps:[]};for(let i=0;i<4;i++){const o=U.offer(s,'body');out.steps.push([U.refusal(s,'body'),o?.price??null,U.upgrade(s,o??{item:{slot:'body'}})]);}
  out.left=BMAdventureMoney.balance(s);out.body=BMAdventureEquipment.snapshot(s).find(i=>i.slot==='body');return out;})()`,c)));
 assert.equal(r.pace,1.35);assert(Math.abs(r.cooldown-2.5*1.35)<1e-9);assert.deepEqual(r.steps,[[null,30,true],[null,60,true],[null,90,true],['max',null,false]]);assert.equal(r.gold-r.left,180);assert.deepEqual(r.body.bonuses,{[mag]:16,[mana]:35,[cd]:-15});}
console.log('equipment-rares: ok');
