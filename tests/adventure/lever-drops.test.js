'use strict';
// 15M.3.1: a drop never holds the lever. What lies over a new hole goes to the nearest safe cell, the same object, in both themes.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const load=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});
const key=p=>p.x+','+p.y,cell=o=>({x:Math.floor(o.x/32),y:Math.floor(o.y/32)}),mid=v=>v*32+16;
function enter(seed,query){const c=load(seed,12,false,'bmAdventurePlanning=sync&'+query);vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);
 const s=c.s,map=c.BMAdventurePhases.published(s).lever.local.mapId;c.target=map;
 vm.runInContext(`globalThis.goTo=target=>{const M=BMAdventureMode,at=(x,y)=>{s.pc.x=x;s.pc.y=y;CollisionSystem.sync(s.pc,s.map);};for(let n=0;s._bmAdventure.mapIndex!==target;n++){if(n>20)throw Error('rota');const here=s._bmAdventure.mapIndex,prev=new Map([[here,null]]),q=[here];
  for(const a of q)for(const e of M.phaseStatus(s).graph.edges)for(const [x,y] of [[e.a,e.b],[e.b,e.a]])if(a===x&&!prev.has(y)){prev.set(y,a);q.push(y);}let to=target;while(prev.get(to)!==here)to=prev.get(to);
  for(const e of [...s.spritesE,...s.estagio.sprites])if(BMAdventureMapContracts.hostile(e))e.vidas=0;
  const ports=M.phaseStatus(s).portals,free=s.map.cells.flatMap((l,x)=>l.map((t,y)=>({x:x*32+16,y:y*32+16,t:t.tipo}))).find(o=>o.t===0&&ports.every(p=>Math.hypot(p.x-o.x,p.y-o.y)>40));at(free.x,free.y);M.stepPhase(s);
  const p=M.phaseStatus(s).portals.find(p=>p.target===to);if(!p?.open)throw Error('portal '+to);at(p.x,p.y);if(!M.stepPhase(s))throw Error('passagem');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);}};`,c);return c;}
function check(name,seed,query){
 const c=enter(seed,query),{s}=c,R=c.BMAdventureLeverRuntime,M=c.BMAdventureMoney;c.goTo(c.target);const map=s.map,lever=R.preview(s),g=s.gamer;assert(lever,name+': lever');
 const sword=()=>({props:{modelo:'espada'}}),pull=()=>R.tryToggle(s,lever,sword()),pits=()=>{const o=[];map.cells.forEach((l,x)=>l.forEach((t,y)=>{if(t.fallPit)o.push({x,y});}));return o;},put=p=>{s.pc.x=mid(p.x);s.pc.y=mid(p.y);};
 const safe=o=>{const p=cell(o),t=map.cells[p.x][p.y];return [0,2].includes(t.tipo)&&!t.fallPit&&c.BMAdventureNavigation.walkable(map,p.x,p.y,'lyra')&&!s.spritesSpike.some(q=>key(cell(q))===key(p))&&!s.spritesO.some(q=>key(cell(q))===key(p));};
 const L=cell(lever),home=[[0,1],[1,0],[-1,0],[0,-1]].map(([x,y])=>({x:L.x+x,y:L.y+y})).find(p=>map.cells[p.x][p.y].tipo===0);assert(home);put(home);s.spritesE.length=0;
 const status=()=>R.status(s).state,next=()=>{const was=pits();assert(pull());const now=pits();assert(pull());return now.filter(p=>!was.some(q=>key(p)===key(q)));},holes=next();assert(holes.length>1);
 const add=(o,p)=>{s.estagio.sprites.push(o);s.incluirInimigos();o.x=mid(p.x);o.y=mid(p.y);return o;};
 // Each kind alone.
 for(const kind of ['heart','manaHeart','hp','mana']){const o=add(g.criarPoder(kind,holes[0].x,holes[0].y),holes[0]),n=s.spritesPoder.length,props={...o.props},was=status();
  assert(pull(),`${name}: ${kind} does not hold the lever`);assert.notEqual(status(),was);assert(safe(o),name+': safe');assert(M.reachable(s).has(key(cell(o))),name+': Lyra reaches it');assert(s.spritesPoder.includes(o)&&s.spritesPoder.length===n);assert.deepEqual({...o.props},props);
  const rest={x:o.x,y:o.y};assert(pull());assert(safe(o));assert(pull());assert(safe(o));if(!pits().some(p=>key(p)===key(cell(rest))))assert.deepEqual({x:o.x,y:o.y},rest,'only what is over a hole moves');
  if(status()!==was)assert(pull());s.spritesPoder.splice(s.spritesPoder.indexOf(o),1);}
 // Several at once, with coins; nothing is taken, lost or doubled, and no two share a cell.
 const many=holes.slice(0,3).map((p,i)=>add(g.criarPoder(['heart','mana','hp'][i],p.x,p.y),p)),gold=M.balance(s);M.drop(s,13,{x:mid(holes[0].x),y:mid(holes[0].y)},{exact:true});
 const value=()=>M.coins(s).reduce((n,k)=>n+k.value,0),total=value(),coins=M.coins(s).length;assert(total>=13);
 for(let i=0;i<6;i++){assert(pull(),name+': pull '+i);assert(many.every(o=>safe(o)&&s.spritesPoder.filter(q=>q===o).length===1));assert.equal(new Set(many.map(o=>key(cell(o)))).size,many.length);assert(M.coins(s).every(safe),name+': coins');assert.equal(value(),total);assert.equal(M.coins(s).length,coins);}
 assert.equal(M.balance(s),gold,'nothing is taken');
 // A visit elsewhere and back.
 const spots=()=>JSON.stringify([many.map(o=>[o.x,o.y]),M.coins(s).map(k=>[k.x,k.y,k.value]),status()]),left=spots(),out=c.BMAdventureMode.phaseStatus(s).graph.edges.flatMap(e=>e.a===c.target?[e.b]:e.b===c.target?[e.a]:[])[0];
 c.goTo(out);assert(!many.some(o=>s.spritesPoder.includes(o)));c.goTo(c.target);assert(s.map===map&&many.every(o=>s.spritesPoder.includes(o)));assert.equal(spots(),left,name+': the same after a visit');
 put(home);assert(pull()&&many.every(safe));if(status()!==0)assert(pull());
 // What is not a drop still holds it: Lyra, an enemy, a box, a chest that is not open yet.
 const e={x:mid(holes[0].x),y:mid(holes[0].y),w:24,h:24,vidas:5,props:{tipo:'npc'}};s.spritesE.push(e);assert(!pull(),name+': enemy');s.spritesE.pop();
 s.spritesO.push({...e,props:{tipo:'objeto'}});assert(!pull(),name+': object');s.spritesO.pop();
 many[0]._bmChestLocked=true;many[0].x=e.x;many[0].y=e.y;assert(!pull(),name+': closed chest');many[0]._bmChestLocked=false;assert(pull()&&safe(many[0]));assert(pull());
 put(holes[0]);if(R.reachable(map,s.pc,L))assert(!pull(),name+': Lyra');
 // An effect neither holds it nor is moved.
 put(home);const fx={...e,props:{}};s.spritesXP.push(fx);assert(pull());assert.deepEqual([fx.x,fx.y],[mid(holes[0].x),mid(holes[0].y)]);s.spritesXP.pop();
}
const CASES={fortaleza:[46,'bmAdventureDifficulty=2'],cavernas:[105,'bmAdventurePhase=2&bmAdventureDestination=cavernas&bmAdventureDifficulty=1']};
for(const [name,[seed,query]] of Object.entries(CASES))check(name,seed,query);
console.log('PASS lever-drops: drops and coins leave the new holes, in both themes, after several pulls and a visit');
