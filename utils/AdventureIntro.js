'use strict';
// BM_INTRO_V1 — prólogo do Modo Aventura: ilustração, música, sequência de mensagens e transição.
// Não planeja nem simula nada: a partida já foi criada na antessala e fica parada por trás.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureIntro=api;})(globalThis,function(root){
const TIMES=Object.freeze({fadeIn:.8,hold:2,fadeOut:1,assetWait:3});
const ART={x:0,y:0,w:860,h:484},MUSIC='assets/interlude.ogg';
let current=null,art=null,artCache=null,fonts=null,fontsReady=false;
const latched=new Set();

const enabled=(search=root.location?.search||'')=>new URLSearchParams(search).get('bmAdventureIntro')!=='0';

// Recursos locais; qualquer falha deixa o prólogo seguir (fundo escuro / fonte de reserva).
function preload(){
    if(!art&&typeof root.Image==='function'){art=new root.Image();art.src='assets/adventure-start.jpeg';}
    if(!fonts){
        const load=(family,file,weight)=>{const face=new root.FontFace(family,`url(${file})`,{weight});return face.load().then(f=>root.document.fonts.add(f));};
        if(typeof root.FontFace==='function'&&root.document?.fonts){
            fonts=Promise.allSettled([load('Alegreya','font/Alegreya-500.woff2','500'),load('Cinzel','font/Cinzel-700.woff2','700')]).then(r=>{
                for(const x of r)if(x.status==='rejected')root.console?.warn?.('[Blue Moon Intro] fonte indisponível',x.reason);
                fontsReady=true;
            });
        }else{fonts=true;fontsReady=true;}
    }
}
const ready=()=>fontsReady&&(!art||art.complete!==false);

// BMSettings e BMGameOver são const de script, não propriedades de window.
const volume=theme=>typeof BMSettings==='undefined'?1:BMSettings.nominal(theme);
function music(scene,action){
    const theme=scene.gamer?.tema;if(!theme)return;
    try{
        if(action==='start'){theme.pause();theme.src=MUSIC;theme.loop=false;theme.volume=volume(theme);}
        if(action==='start'||action==='resume')BMGameOver.playAudio(theme,'prólogo');
        if(action==='pause')theme.pause();
        if(action==='end'){theme.pause();if(theme.removeAttribute)theme.removeAttribute('src');else theme.src='';theme.volume=volume(theme);}
    }catch(e){root.console?.warn?.('[Blue Moon Intro] música',e);}
}

function begin(scene){
    latched.clear();current=null;
    if(!enabled())return false;
    preload();
    current={scene,run:scene._bmAdventure,phase:'fadeIn',t:0,time:0,sequence:null,pages:null,images:null,waited:0,playing:true,focused:true};
    scene.paused=true;if(scene.pc)scene.pc.vx=scene.pc.vy=0;
    music(scene,'start');
    return true;
}
function startMessages(c){
    const assets=c.scene.assets;
    c.images={hud:assets.img('hud'),portrait:assets.img('lyraAdventurePortrait')};
    c.pages=root.BMMessageWindow.layout(c.scene.ctx,root.BMAdventurePrologue,c.images);
    c.sequence=root.BMMessageSequence.create({pages:c.pages,skippable:true});
}
const artAlpha=c=>c.phase==='fadeIn'?Math.min(1,c.t/TIMES.fadeIn):c.phase==='fadeOut'?c.from*Math.max(0,1-c.t/TIMES.fadeOut):c.phase==='release'?0:1;
// A saída parte do brilho atual: cancelar durante o fade-in não faz a imagem saltar.
const enter=(c,phase)=>{if(phase==='fadeOut')c.from=artAlpha(c);c.phase=phase;c.t=0;};

function drawArt(ctx,alpha){
    if(!art||art.complete===false||!art.naturalWidth)return;
    // Reduz a imagem original uma única vez, já no tamanho final do canvas.
    if(!artCache&&root.document?.createElement){
        artCache=root.document.createElement('canvas');artCache.width=ART.w;artCache.height=ART.h;
        const g=artCache.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(art,0,0,ART.w,ART.h);
    }
    ctx.globalAlpha=alpha;ctx.drawImage(artCache||art,ART.x,ART.y,ART.w,ART.h);ctx.globalAlpha=1;
}
function draw(c){
    const s=c.scene,ctx=s.ctx;
    ctx.save();
    try{
        ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
        ctx.fillStyle='#090b11';ctx.fillRect(0,0,s.w,s.h);
        ctx.scale(s.w/860,s.h/640);
        drawArt(ctx,artAlpha(c));
        if(c.phase==='messages'){
            const v=c.sequence.snapshot();
            root.BMMessageWindow.draw(ctx,c.images,c.pages[v.page],{open:v.open,revealed:v.revealed,complete:v.state==='complete',closing:v.state==='closing',time:c.time});
        }
        if(c.phase==='release'){ctx.fillStyle='#000';ctx.fillRect(0,0,860,640);}
    }finally{ctx.restore();}
}

// Perda de foco: pausa já no evento, pois o laço de quadros para numa aba oculta.
function blur(){const c=current;if(!c?.focused)return;c.focused=false;latched.clear();if(c.playing)music(c.scene,'pause');}
// input: {held:Set de 'confirm'|'back'|'start', any:boolean, focused:boolean}. Devolve true ao terminar.
function tick(scene,dt,input){
    const c=current;if(!c)return false;
    if(c.scene!==scene||c.run!==scene._bmAdventure){stop();return false;}
    if(!input.focused){blur();draw(c);return false;}
    if(!c.focused){c.focused=true;if(c.playing&&!scene.gamer?.tema?.ended)music(scene,'resume');}
    const action=input.held.has('confirm')||latched.has('confirm');
    const cancel=['back','start'].some(k=>input.held.has(k)||latched.has(k));
    latched.clear();
    scene.paused=true;c.time+=dt;c.t+=dt;
    if(c.phase==='fadeIn'||c.phase==='hold'){
        // Cancelar vale desde o primeiro quadro, mas não com um botão herdado do menu.
        if(!cancel)c.cancelArmed=true;
        if(cancel&&c.cancelArmed)enter(c,'fadeOut');
        else if(c.phase==='fadeIn'){
            if(!ready()&&c.waited<TIMES.assetWait){c.waited+=dt;c.t=0;}
            else if(c.t>=TIMES.fadeIn)enter(c,'hold');
        }else if(c.t>=TIMES.hold){
            try{startMessages(c);enter(c,'messages');}
            catch(e){root.console?.error?.('[Blue Moon Intro]',e);enter(c,'fadeOut');}
        }
    }else if(c.phase==='messages'){
        if(c.sequence.step(dt,{action,cancel})==='closed')enter(c,'fadeOut');
    }else if(c.phase==='fadeOut'){
        const theme=scene.gamer?.tema;
        if(theme){if(c.volume===undefined)c.volume=theme.volume;theme.volume=c.volume*Math.max(0,1-c.t/TIMES.fadeOut);}
        if(c.t>=TIMES.fadeOut){music(scene,'end');c.playing=false;enter(c,'release');}
    }else if(c.phase==='release'&&!input.any){
        // Só devolve o controle com tudo solto: a confirmação não vira golpe na antessala.
        draw(c);current=null;scene.paused=false;return true;
    }
    draw(c);
    return false;
}
function stop(){if(current?.playing)music(current.scene,'end');current=null;latched.clear();}

if(enabled())preload();
return Object.freeze({
    TIMES,enabled,preload,begin,tick,blur,stop,
    active:()=>!!current,
    latch:name=>{if(current&&name)latched.add(name);},
    status:()=>current?{phase:current.phase,...(current.sequence?current.sequence.snapshot():{})}:null,
});
});
