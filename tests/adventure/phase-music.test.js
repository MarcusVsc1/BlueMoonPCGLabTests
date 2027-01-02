'use strict';
// Música por temática da fase: começa após o portão, segue contínua entre mapas e termina no corredor, na derrota, no reinício e no título.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),SRC='assets/dungeon%201.ogg',DT=1/60;
const file=path.join(root,decodeURIComponent(SRC));assert(fs.existsSync(file));const head=fs.readFileSync(file).subarray(0,20000).toString('latin1');assert(/LOOPSTART=\d+/.test(head)&&/LOOPLENGTH=\d+/.test(head));
const boot=(geometry,extra='')=>{const c=load(3,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=${geometry}${extra}`),s=c.cena1,t=s.gamer.tema,log=[];
 t.play=function(){this.paused=false;this.ended=false;log.push(this.src);return Promise.resolve();};t.pause=function(){this.paused=true;};t.removeAttribute=function(){this.src='';};
 const M=c.BMAdventureMode,P=c.BMAdventurePhases;M.start(s);
 const go=target=>{for(const p of P.status(s).portals)P.setPortalRequirement?.(s,p.target,'x',true);const q=P.status(s).portals.find(p=>p.target===target);for(const e of s.spritesE)e.vidas=0;s.spritesE.length=0;s.pc.x=0;s.pc.y=0;M.stepPhase(s);s.pc.x=q.x;s.pc.y=q.y;assert(M.stepPhase(s),'portal '+target);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);};
 return {c,s,t,log,M,P,go,run:()=>s._bmAdventure};};
for(const geometry of ['fortaleza','ruinas','santuario','cavernas']){
 const b=boot(geometry),{c,s,t,log,go}=b;assert.deepEqual(log,[],'silêncio na antessala');assert(Object.values(s.assets.audios).some(a=>String(a.src).includes('dungeon')),'decodificada antes');
 c.BMTestEnterDungeon(s);assert.deepEqual(log,[SRC],geometry);assert.equal(t.loop,true);
 const g=b.P.status(s).graph,next=g.spine[1];go(next);go(0);go(next);assert.deepEqual(log,[SRC],'contínua entre mapas e revisitas');assert.equal(t.paused,false);
 if(geometry==='fortaleza'){
  // Volume, pausa e foco pertencem ao tocador comum: mudar o volume não a reinicia.
  c.BMSettings?.set?.('bgm',40);go(0);go(next);assert.deepEqual(log,[SRC]);
  for(const j of g.spine.slice(2))go(j);assert.deepEqual(log,[SRC]);
  // Última escada: fade gradual até o silêncio no corredor.
  const volume=t.volume;for(const p of b.P.status(s).portals)b.P.setPortalRequirement(s,p.target,'x',true);s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;const q=b.P.status(s).portals.find(p=>p.kind==='phase');s.pc.x=0;s.pc.y=0;b.M.stepPhase(s);s.pc.x=q.x;s.pc.y=q.y;assert(b.M.stepPhase(s));b.M.tickTransition(s,DT);b.M.tickTransition(s,DT);assert(t.volume<volume&&t.volume>0&&!t.paused,'fade');
  for(let i=0;i<100&&b.M.transitionActive(s);i++)b.M.tickTransition(s,DT);for(let i=0;i<240;i++)s.passo(DT);assert.equal(b.run().mapIndex,-2);assert.equal(t.paused,true);assert.equal(t.volume,volume,'volume restaurado para a próxima faixa');assert.deepEqual(log,[SRC]);
  // Chefe, resultados e interlúdio mantêm as próprias faixas; a fase 2 ainda não tem tema nem música.
  c.BMTestCrossBoss(s);assert.deepEqual(log,[SRC,'assets/boss%202.ogg','assets/victory.ogg','assets/magical.ogg']);assert.equal(b.run().phaseIndex,1);
 }
}
{// Derrota: a faixa é do Aventura, então o Game Over não a retoma. Reinício: silêncio até o novo portão, do início.
 const b=boot('fortaleza'),{c,s,t,log,M}=b;c.BMTestEnterDungeon(s);assert(c.BMAdventureMusic.owns(t));M.restart(s);assert(t.paused&&!t.src);assert.equal(b.run().mapIndex,-1);c.BMTestEnterDungeon(s);assert.deepEqual(log,[SRC,SRC]);
 M.returnToSelection(s);assert(t.paused&&!t.src,'título');assert(!c.BMAdventureMusic.owns(t));
 // Outra faixa colocada no tocador (Tradicional, Game Over) deixa de ser nossa e não é tocada por nós.
 t.src='assets/gameover.ogg';t.play();c.BMAdventureMusic.reset(s);c.BMAdventureMusic.step(s,1);assert.equal(t.src,'assets/gameover.ogg');assert.equal(t.paused,false);
}
{// Temática sem trilha: nenhuma lógica extra, só não toca.
 const M=require('../../utils/AdventureMusic');assert.equal(M.trackOf({phaseIndex:0}).src,SRC);assert.equal(M.trackOf({phaseIndex:1}),null);assert.equal(M.trackOf({phaseIndex:1,journey:{themes:['fortaleza','fortaleza']}}).src,SRC);
}
console.log('OK phase-music');
