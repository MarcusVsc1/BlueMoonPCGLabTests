'use strict';
// 15H.6B — prólogo do Aventura e sistema reutilizável de mensagens.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const Sequence=require('../../utils/MessageSequence'),Windows=require('../../utils/MessageWindow'),Prologue=require('../../utils/AdventurePrologue');
const root=path.resolve(__dirname,'../..'),report={};

const APPROVED=[
    'Na noite em que a Lua Azul iluminou os céus, um reino outrora pacífico foi atacado pelas forças malignas de uma poderosa Bruxa.',
    'As muralhas sucumbiram, os cavaleiros tombaram e o rei foi levado para o castelo da Bruxa.',
    'Sua filha, a jovem princesa Lyra, assistiu impotente à destruição de seu lar.',
    'Embora fosse de sangue real, Lyra era uma garota comum. Jamais empunhara uma espada ou conjurara um feitiço.',
    'Ainda assim, estava disposta a enfrentar qualquer perigo para salvar seu pai.',
    'Foi então que um antigo pingente que carregava junto ao peito começou a brilhar.',
    'Segundo as lendas, aquele artefato era capaz de conceder poder ilimitado ao seu portador.',
    'Movido pela determinação da jovem, o pingente despertou, concedendo-lhe a força e os poderes que jamais imaginara possuir.',
    'Agora, diante dos portões do castelo da Bruxa, Lyra estava prestes a iniciar sua aventura.',
    '— Espere por mim, pai. Eu vou te trazer de volta.',
];
assert.deepEqual(Prologue.map(p=>p.text),APPROVED,'texto aprovado');
assert(Prologue.slice(0,9).every(p=>!p.speaker&&!p.portrait),'narração sem interlocutor');
assert.equal(Prologue[9].speaker,'Lyra');

// ---- diagramação (métrica simulada de 11 px por caractere) ----
{
    const ctx={save(){},restore(){},measureText:s=>({width:Array.from(s).length*11})},portrait={naturalWidth:256,naturalHeight:266};
    const pages=Windows.layout(ctx,Prologue,{portrait});
    assert.equal(pages.length,10,'as dez páginas cabem sem paginação extra');
    pages.forEach((p,i)=>{
        assert.equal(p.lines.map(l=>l.text).join(' '),APPROVED[i],'página '+(i+1)+' íntegra');
        assert(p.lines.every(l=>ctx.measureText(l.text).width<=p.width&&l.runs.map(r=>r.text).join('')===l.text));
        assert(p.lines.length<2||p.lines.every(l=>l.text.includes(' ')),'sem palavra isolada na página '+(i+1));
    });
    const colored=(i,c)=>pages[i].lines.flatMap(l=>l.runs.filter(r=>r.color===c).map(r=>r.text)).join(' ').trim();
    assert.equal(colored(0,'blue'),'Lua Azul');assert.equal(colored(0,'gold'),'Bruxa');assert.equal(colored(6,'blue').replace(/\s+/g,' '),'poder ilimitado');
    assert(pages[9].face&&pages[9].x>pages[0].x&&pages[9].lines[0].text.startsWith('— Espere'),'retrato à esquerda do texto');
    assert(!Windows.layout(ctx,[{text:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa — b'}])[0].lines.some(l=>l.text==='—'),'travessão nunca isolado');
    const long=APPROVED.join(' '),split=Windows.layout(ctx,[{text:long,speaker:'Lyra'},{text:long}]);
    assert(split.length>2&&split.every(p=>p.lines.length<=(p.speaker?2:3)),'texto longo pagina por linhas completas');
    assert.equal(split.filter(p=>p.speaker).flatMap(p=>p.lines.map(l=>l.text)).join(' '),long);
    report.layout=true;
}

// ---- controle da sequência ----
{
    const DT=1/60;
    const make=(o={})=>{const events=[];const s=Sequence.create({pages:o.pages||APPROVED.map(text=>({text})),skippable:o.skippable,onDone:e=>events.push(e)});return {s,events,
        run(seconds,input){for(let i=0;i<Math.round(seconds/DT);i++)s.step(DT,input);return s.snapshot();},
        tap(){this.run(DT,{action:true});return this.run(DT,{});}};};
    let q=make();
    assert.equal(q.run(.1,{}).state,'opening');assert.equal(q.s.snapshot().revealed,0,'texto só depois de expandir');
    q.tap();assert.equal(q.run(.2,{}).state,'typing','toque na abertura é ignorado');
    const before=q.s.snapshot().revealed;const after=q.run(1,{}).revealed;assert(after>before+20&&after<before+37,'cerca de 35 caracteres por segundo');
    let v=q.tap();assert.equal(v.state,'complete');assert.equal(v.page,0,'um toque completa e não avança');
    v=q.tap();assert.equal(v.page,1);assert.equal(v.state,'typing');
    // ação mantida: acelera, completa sozinha e não vira a página
    const normal=make(),held=make();normal.run(1,{});held.run(.18+DT,{});held.run(.8,{action:true});
    assert(held.s.snapshot().revealed>normal.s.snapshot().revealed*1.8,'ação mantida acelera');
    v=held.run(5,{action:true});assert.equal(v.state,'complete');assert.equal(v.page,0,'mantida não avança');
    v=held.run(DT,{});assert.equal(v.page,0,'soltar depois de manter não avança');
    // pressionada no fim da escrita: soltar rápido não completa e avança na mesma pressão
    const edge=make({pages:[{text:'abc'},{text:'def'}]});edge.run(.18+DT,{});edge.run(.2,{action:true});assert.deepEqual([edge.s.snapshot().state,edge.run(DT,{}).page],['complete',0]);
    // botão herdado da tela anterior não conta
    const inherited=make();inherited.run(1,{action:true});assert.equal(inherited.run(DT,{}).state,'typing');
    // dez páginas, um encerramento
    q=make();q.run(.3,{});for(let i=0;i<10;i++){q.tap();assert.equal(q.s.snapshot().page,i);q.tap();}
    assert.equal(q.run(.3,{}).state,'closed');assert.deepEqual(q.events,[{skipped:false}]);q.tap();q.run(1,{cancel:true});assert.equal(q.events.length,1);
    // cancelar recolhe; sequência não pulável ignora
    q=make();q.run(.5,{});assert.equal(q.run(DT,{cancel:true}).state,'closing');assert.equal(q.run(.2,{cancel:true}).state,'closed');assert.deepEqual(q.events,[{skipped:true}]);
    q=make({skippable:false,pages:[{text:'um'}]});q.run(.5,{});assert.notEqual(q.run(.3,{cancel:true}).state,'closed');q.tap();assert.equal(q.run(.3,{}).state,'closed');
    // pontuação faz uma pausa curta
    const t=Sequence.timeline('a, b',35);assert(t[2]-t[1]>t[1]-t[0]+.1);
    report.sequence=true;
}

// ---- integração: título → Aventura, com joystick ----
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'});
function game(query=''){
    const c=load(4242,12,false,'bmAdventurePlanning=sync'+(query?'&'+query:'')),over=vm.runInContext('BMGameOver',c),s=c.cena1,pad={index:0,id:'teste',mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    c.navigator.getGamepads=()=>[pad];
    const theme=s.gamer.tema,log=[];let ended=false;
    const play=theme.play?.bind(theme),pause=theme.pause.bind(theme);
    theme.play=()=>{log.push(['play',theme.src,theme.loop]);return play?.()??Promise.resolve();};theme.pause=()=>{log.push(['pause']);pause();};
    Object.defineProperty(theme,'ended',{get:()=>ended,configurable:true});
    let starts=0;const lifecycle=c.BMAdventurePlanningLifecycle;c.BMAdventurePlanningLifecycle={...lifecycle,start:x=>{starts++;return lifecycle.start(x);}};
    let steps=0;
    const g={c,s,over,theme,log,pad,get starts(){return starts;},get steps(){return steps;},
        // como o laço do jogo: o quadro roda e depois os comandos são lidos
        frames(n,dt=1/60){for(let i=0;i<n;i++){over.tick(s,dt);vm.runInContext('input.update()',c);}},
        button(i,down){pad.buttons[i]={pressed:down,value:+down};},
        tap(i=0){this.button(i,true);this.frames(2);this.button(i,false);this.frames(2);},
        choose(mode){assert(over.bootTitle(s),'título');assert(over.selectTitleMode(s,mode));this.frames(40);
            const passo=s.passo;if(!passo.counted){s.passo=function(...a){steps++;return passo.apply(this,a);};s.passo.counted=true;}},
        phase(){return c.BMAdventureIntro.status()?.phase??null;},
        until(test,limit=4000){for(let i=0;i<limit;i++){if(test())return true;this.frames(1);}return false;},
        plan(){c.BMTestEnterDungeon(s);const P=c.BMAdventurePhases;return JSON.stringify([P.matrix(P.current(s)),P.puzzleRegistry(s)?.entries?.map(e=>[e.family,e.level,e.mapId]),s.spritesE.map(e=>[e.x,e.y,e.imgX,e.imgY])]);},
    };
    return g;
}
const plays=g=>g.log.filter(e=>e[0]==='play');

let reference;
{
    const g=game('bmAdventureIntro=0');g.choose('adventure');
    assert(!g.c.BMAdventureIntro.enabled()&&!g.c.BMAdventureIntro.active()&&!g.s.paused,'desativado: direto na antessala');
    g.frames(60);assert(g.steps>0);assert.equal(plays(g).filter(e=>/interlude/.test(e[1])).length,0,'sem música do prólogo');assert.equal(g.starts,1);
    reference=g.plan();report.disabled=true;
}
for(const query of ['','bmAdventureIntro=1']){
    const g=game(query);g.choose('adventure');
    assert(g.c.BMAdventureIntro.active(),'prólogo ativo: '+(query||'padrão'));assert(g.s.paused&&g.over.active()&&g.over.pauseActive());
    assert.equal(g.starts,1,'planejamento iniciado uma vez');
    assert.equal(plays(g).length,1);assert(/interlude\.ogg$/.test(plays(g)[0][1])&&plays(g)[0][2]===false,'interlude sem loop');
    const at=[g.s.pc.x,g.s.pc.y],steps=g.steps;
    assert(g.until(()=>g.phase()==='messages'),'janela abre depois da ilustração');
    assert(g.until(()=>g.c.BMAdventureIntro.status().state==='typing'));g.tap(3);g.tap(7);assert.equal(g.c.BMAdventureIntro.status().page,0);
    if(!query){
        g.tap(9);assert.equal(g.c.BMAdventureIntro.status().state,'closing','Start cancela');assert(g.until(()=>g.phase()==='fadeOut',30));
    }else{
        const pages=()=>g.c.BMAdventureIntro.status();
        for(let i=0;i<10&&g.phase()==='messages';i++){
            assert(g.until(()=>pages().state==='typing'||pages().state==='complete'));assert.equal(pages().page,i);
            g.tap(0);assert.equal(pages().state,'complete');g.tap(0);
        }
        assert.equal(g.until(()=>g.phase()==='fadeOut'),true);
    }
    g.button(0,true);
    assert(g.until(()=>g.phase()==='release'));g.frames(30);
    assert.equal(g.phase(),'release','botão segurado não entrega o controle');
    assert.equal(g.steps,steps,'nenhum passo de jogo durante o prólogo');assert.deepEqual([g.s.pc.x,g.s.pc.y],at);
    g.button(0,false);g.frames(1);
    assert(!g.c.BMAdventureIntro.active()&&!g.s.paused);
    assert.equal(g.theme.getAttribute?.('src')??g.theme.src,g.theme.getAttribute?null:'','música encerrada');assert.equal(plays(g).length,1,'música tocada uma única vez');
    g.frames(60);assert(g.steps>steps);assert.equal(g.s.spritesT.length,0,'sem golpe ao entrar na antessala');
    // controle positivo: o mesmo botão, fora do prólogo, golpeia
    g.button(0,true);g.frames(2);assert(g.s.spritesT.length>0,'o botão de ação é o da espada');g.button(0,false);g.frames(60);
    assert.equal(g.plan(),reference,'mesmo plano com e sem prólogo');assert.equal(g.starts,1);
    // mapa seguinte e nova partida
    assert(!g.c.BMAdventureIntro.active());g.c.BMAdventureMode.restart(g.s);assert(!g.c.BMAdventureIntro.active(),'reinício da partida não repete');
    if(query){g.c.BMAdventureMode.returnToSelection(g.s);g.choose('adventure');assert(g.c.BMAdventureIntro.active(),'nova partida pelo título repete');g.c.BMAdventureIntro.stop();}
}
report.enabled=true;
{
    // cancelar já no fade-in, sem foco congela, falha de áudio não impede
    const g=game();g.choose('adventure');g.frames(3);assert.equal(g.phase(),'fadeIn');g.tap(1);assert.equal(g.phase(),'fadeOut');
    assert(g.until(()=>!g.c.BMAdventureIntro.active(),200),'cancelamento imediato termina');
    const f=game();f.choose('adventure');const intro=f.c.BMAdventureIntro,input={held:new Set(),any:false,focused:false};
    for(let i=0;i<600;i++)intro.tick(f.s,1/60,input);assert.equal(intro.status().phase,'fadeIn','sem foco não avança');
    assert.deepEqual(f.log.at(-1),['pause']);
    intro.tick(f.s,1/60,{...input,focused:true});assert.equal(f.log.at(-1)[0],'play','retoma a música');
    f.theme.play=()=>Promise.reject(Error('áudio indisponível'));f.s.gamer.tema.pause();
    assert(f.until(()=>f.phase()==='messages'),'falha de áudio não impede');intro.stop();
    // volume do jogador respeitado; a música sai em fade junto com a imagem
    const v=game();vm.runInContext("BMSettings.set('bgm',40)",v.c);v.choose('adventure');assert(Math.abs(v.theme.volume-.4)<1e-9,'volume da música');
    v.frames(3);v.tap(1);v.frames(30);assert(v.theme.volume>0&&v.theme.volume<.4,'fade da música');
    assert(v.until(()=>!v.c.BMAdventureIntro.active(),200));assert(Math.abs(v.theme.volume-.4)<1e-9);
    // o evento de perda de foco pausa a música mesmo sem novos quadros
    const b=game();b.choose('adventure');b.c.BMAdventureIntro.blur();assert.deepEqual(b.log.at(-1),['pause']);b.frames(1);assert.equal(b.log.at(-1)[0],'play');b.c.BMAdventureIntro.stop();
    const t=game();t.choose('traditional');assert(!t.c.BMAdventureIntro.active()&&plays(t).every(e=>!/interlude/.test(e[1])),'Tradicional intocado');
    report.edges=true;
}
console.log(JSON.stringify(report));
