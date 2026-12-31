'use strict';
// BM_MESSAGES_V1 — controle de uma sequência de mensagens: abertura, texto progressivo,
// comandos e fechamento. Não desenha nem lê teclado: recebe só "ação/cancelar pressionados".
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMMessageSequence=api;})(globalThis,function(){
const RULES=Object.freeze({open:.18,close:.15,cps:35,fast:4,hold:.25});
const PAUSE=Object.freeze({',':.12,';':.12,':':.12,'.':.22,'!':.22,'?':.22,'…':.22,'—':.15});

// Instante (s) em que cada caractere aparece; a pausa vem depois da pontuação.
function timeline(text,cps){let t=0;return Array.from(text,c=>{t+=1/cps;const at=t;t+=PAUSE[c]||0;return at;});}

// pages: [{text, wait?}] já diagramadas; wait: segundos de silêncio antes de escrever, que a confirmação também pula; skippable permite cancelar a sequência inteira.
function create({pages,skippable=true,onDone=null,rules=RULES}){
    if(!pages?.length)throw new RangeError('Sequência de mensagens vazia.');
    let state='opening',elapsed=0,open=0,index=0,clock=-(pages[0].wait||0),times=timeline(pages[0].text,rules.cps),closeFrom=1,done=false,skipped=false;
    let press=null,armed=false,cancelArmed=false;
    const revealed=()=>{if(state==='opening')return 0;let n=0;while(n<times.length&&times[n]<=clock)n++;return n;};
    function complete(){clock=times[times.length-1]??0;state='complete';}
    function close(skip){if(state==='closing'||state==='closed')return;skipped=skip;closeFrom=open;state='closing';elapsed=0;press=null;}
    function advance(){
        if(index===pages.length-1){close(false);return;}
        index++;clock=-(pages[index].wait||0);times=timeline(pages[index].text,rules.cps);state='typing';
    }
    function step(dt,{action=false,cancel=false}={}){
        if(state==='closed')return state;
        // Um botão já pressionado ao abrir só vale depois de solto.
        if(!cancel)cancelArmed=true;else if(cancelArmed&&skippable){cancelArmed=false;close(true);}
        if(!action){
            if(press&&press.time<rules.hold&&press.page===index){
                if(press.state==='typing'&&state==='typing')complete();
                else if(press.state==='complete'&&state==='complete')advance();
            }
            press=null;armed=true;
        }else if(armed){armed=false;press={time:0,state,page:index};}
        else if(press)press.time+=dt;
        if(state==='opening'){
            elapsed+=dt;open=Math.min(1,elapsed/rules.open);
            if(open>=1){state='typing';if(press)press=null;}
        }else if(state==='typing'){
            // A ação mantida acelera a escrita e nunca vira a página.
            clock+=dt*(press&&press.time>=rules.hold?rules.fast:1);
            if(revealed()>=times.length)complete();
        }else if(state==='closing'){
            elapsed+=dt;open=Math.max(0,closeFrom*(1-elapsed/rules.close));
            if(elapsed>=rules.close){state='closed';open=0;if(!done){done=true;onDone?.({skipped});}}
        }
        return state;
    }
    return Object.freeze({step,snapshot:()=>({state,open,page:index,revealed:state==='closing'||state==='closed'?times.length:revealed(),length:times.length,skipped})});
}
return Object.freeze({RULES,create,timeline});
});
