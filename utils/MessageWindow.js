'use strict';
// BM_MESSAGES_V1 — diagramação e desenho da janela de mensagens. Não conhece o conteúdo,
// o modo de jogo nem os comandos; desenha sobre o que já estiver no canvas.
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./UIThemes'):root.BMUIThemes);if(common)module.exports=api;else root.BMMessageWindow=api;})(globalThis,function(T){
// Medidas no canvas de 860×640. A moldura é a vine-brown (x0 y576) com ornamentos a 75% da referência 576×384.
const STYLE=Object.freeze({
    rect:Object.freeze({x:12,y:496,w:836,h:132}),frame:'vine-brown',ornament:.75*860/576,
    fill:'rgba(11,16,32,0.9)',colors:Object.freeze({text:'#F5EBD5',gold:'#E8C477',blue:'#91D9FF'}),
    font:'500 25px "Alegreya", Georgia, serif',nameFont:'700 22px "Cinzel", Georgia, serif',
    lineHeight:31,nameHeight:30,padX:52,indicatorSpace:24,portraitHeight:113,portraitGap:18,
});

// A portrait is an image, or {image,sx,sy,sw,sh} for one face of a sheet.
const crop=p=>{const image=p?.image||p;return image?.naturalWidth?{image,sx:p.sx||0,sy:p.sy||0,sw:p.sw||image.naturalWidth,sh:p.sh||image.naturalHeight}:null;};
// page.side: 'left' (default) or 'right'.
function columns(style,page,portrait){
    const r=style.rect,p=crop(portrait),w=p?style.portraitHeight*p.sw/p.sh:0,right=page.side==='right',face=p?{x:right?r.w-18-w:18,y:r.h-6-style.portraitHeight,w,h:style.portraitHeight}:null;
    if(face&&right){const end=Math.floor(face.x)-style.portraitGap;return {face,x:style.padX,width:end-style.padX-style.indicatorSpace,indicator:end-14};}
    const x=face?Math.ceil(face.x+face.w)+style.portraitGap:style.padX;
    return {face,x,width:r.w-x-style.padX-style.indicatorSpace};
}

// Divide as palavras em linhas equilibradas usando o menor número de linhas possível.
function balance(words,measure,width){
    const n=words.length,greedy=[0];
    for(let i=1,start=0;i<n;i++)if(measure(words.slice(start,i+1).join(' '))>width){greedy.push(i);start=i;}
    const count=greedy.length;
    // best[l][i]: menor custo para pôr as palavras i..n-1 em l linhas.
    const best=Array.from({length:count+1},()=>Array(n+1).fill(Infinity)),next=best.map(row=>row.slice());
    best[0][n]=0;
    for(let l=1;l<=count;l++)for(let i=n-1;i>=0;i--)for(let j=i+1;j<=n;j++){
        const w=measure(words.slice(i,j).join(' '));
        if(w>width&&j>i+1)break;
        const cost=(width-w)**2+best[l-1][j];
        if(cost<best[l][i]){best[l][i]=cost;next[l][i]=j;}
    }
    if(!Number.isFinite(best[count][0]))return greedy.map((a,k)=>[a,greedy[k+1]??n]);
    const lines=[];for(let l=count,i=0;l>0;l--){const j=next[l][i];lines.push([i,j]);i=j;}
    return lines;
}

// content: [{text, speaker?, portrait?, highlights?:{trecho:cor}}] -> páginas prontas para desenhar.
// Texto que excede a janela continua em outra página, sempre em linhas inteiras.
function layout(ctx,content,images={},style=STYLE){
    const result=[];
    ctx.save();
    for(const page of content){
        ctx.font=style.font;
        const text=page.text.normalize('NFC'),portrait=page.portrait?images[page.portrait]:null,col=columns(style,page,portrait);
        const colors=Array(text.length).fill('text');
        for(const [part,color] of Object.entries(page.highlights||{})){
            const at=text.indexOf(part);if(at<0||!style.colors[color])throw new RangeError('Destaque inválido: '+part);
            colors.fill(color,at,at+part.length);
        }
        // O travessão de fala nunca fica sozinho na linha.
        const words=[],starts=[];
        for(const m of text.matchAll(/[^ ]+/g)){
            const last=words.length-1;
            if(last>=0&&words[last]==='—')words[last]+=' '+m[0];else{words.push(m[0]);starts.push(m.index);}
        }
        const lines=balance(words,s=>ctx.measureText(s).width,col.width).map(([a,b])=>{
            const value=words.slice(a,b).join(' '),from=starts[a],runs=[];
            for(let i=0;i<value.length;i++){
                const color=colors[from+i],last=runs[runs.length-1];
                if(last&&last.color===color)last.text+=value[i];
                else runs.push({color,text:value[i],dx:ctx.measureText(value.slice(0,i)).width});
            }
            return {text:value,runs};
        });
        const usable=style.rect.h-2*14-(page.speaker?style.nameHeight:0),max=Math.max(1,Math.floor(usable/style.lineHeight));
        for(let i=0;i<lines.length;i+=max){
            const slice=lines.slice(i,i+max);
            result.push({speaker:page.speaker||null,portrait:page.portrait||null,lines:slice,text:slice.map(l=>l.text).join('\n'),
                face:col.face,x:col.x,width:col.width,indicator:col.indicator??null});
        }
    }
    ctx.restore();
    return result;
}

// A arte vine não é simétrica: os ornamentos passam do meio da célula, e o trecho reto de cada lado fica em outro lugar.
// Em px da célula: at = onde termina o primeiro canto; from/to = madeira lisa que se repete, sem ornamento nem emenda.
const EDGE=16,SIDES=Object.freeze({top:{at:48,from:48,to:80},bottom:{at:48,from:24,to:48},left:{at:48,from:48,to:64},right:{at:40,from:16,to:40}});
// Cada peça é copiada 1:1 antes de ampliar: a interpolação nunca alcança os pixels da peça vizinha.
function piece(hud,f,x,y,w,h,k){
    const make=(cw,ch)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;return c;},raw=make(w,h),out=make(Math.round(w*k),Math.round(h*k));
    raw.getContext('2d').drawImage(hud,f.x+x,f.y+y,w,h,0,0,w,h);
    const g=out.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(raw,0,0,w,h,0,0,out.width,out.height);
    return out;
}
// Moldura com bordas repetidas (nunca esticadas), composta uma vez por janela. Trechos alternados são espelhados para a madeira não mostrar emenda.
function paintWindow(g,hud,style){
    const {w,h}=style.rect,f=T.frames[style.frame],k=Math.round(f.w*style.ornament)/f.w,px=v=>Math.round(v*k),{top,bottom,left,right}=SIDES;
    g.fillStyle=style.fill;g.fillRect(3,3,w-6,h-6);
    const run=(strip,start,end,across,vertical)=>{
        const size=vertical?strip.height:strip.width;
        for(let a=start,i=0;a<end;a+=size,i++){
            const n=Math.min(size,end-a),sw=vertical?strip.width:n,sh=vertical?n:strip.height;
            g.save();g.translate(vertical?across:a,vertical?a:across);
            if(i%2){if(vertical){g.translate(0,n);g.scale(1,-1);}else{g.translate(n,0);g.scale(-1,1);}}
            const o=i%2?size-n:0;g.drawImage(strip,vertical?0:o,vertical?o:0,sw,sh,0,0,sw,sh);g.restore();
        }
    };
    run(piece(hud,f,top.from,0,top.to-top.from,EDGE,k),px(top.at),w-px(f.w-top.at),0,false);
    run(piece(hud,f,bottom.from,f.h-EDGE,bottom.to-bottom.from,EDGE,k),px(bottom.at),w-px(f.w-bottom.at),h-px(EDGE),false);
    run(piece(hud,f,0,left.from,EDGE,left.to-left.from,k),px(left.at),h-px(f.h-left.at),0,true);
    run(piece(hud,f,f.w-EDGE,right.from,EDGE,right.to-right.from,k),px(right.at),h-px(f.h-right.at),w-px(EDGE),true);
    const corner=(x,y,cw,ch)=>{const c=piece(hud,f,x,y,cw,ch,k);g.drawImage(c,x?w-c.width:0,y?h-c.height:0);};
    corner(0,0,top.at,left.at);corner(top.at,0,f.w-top.at,right.at);corner(0,left.at,bottom.at,f.h-left.at);corner(bottom.at,right.at,f.w-bottom.at,f.h-right.at);
}
const layers=new WeakMap();
// O retrato fica sob a moldura, por isso cada retrato tem sua própria camada.
function layer(hud,face,portrait,style){
    let cache=layers.get(hud);if(!cache){cache=new Map();layers.set(hud,cache);}
    const key=style.frame+':'+style.rect.w+'x'+style.rect.h+':'+(face?[crop(portrait).image.src,crop(portrait).sx,crop(portrait).sy,face.x].join():'');
    if(!cache.has(key)){
        const make=()=>{const c=document.createElement('canvas');c.width=style.rect.w;c.height=style.rect.h;return c;},back=make(),frame=make(),out=make(),g=out.getContext('2d');
        paintWindow(frame.getContext('2d'),hud,{...style,fill:'rgba(0,0,0,0)'});
        g.fillStyle=style.fill;g.fillRect(3,3,style.rect.w-6,style.rect.h-6);
        if(face){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const p=crop(portrait);g.drawImage(p.image,p.sx,p.sy,p.sw,p.sh,face.x,face.y,face.w,face.h);}
        g.drawImage(frame,0,0);cache.set(key,out);
    }
    return cache.get(key);
}

// view: {open:0..1, revealed, complete, time}. Só desenha o texto com a janela totalmente aberta.
function draw(ctx,images,page,view,style=STYLE){
    const r=style.rect,open=Math.max(0,Math.min(1,view.open));
    if(open<=0)return;
    const hud=images.hud,h=Math.max(2,r.h*open),y=r.y+(r.h-h)/2;
    ctx.save();
    try{
        ctx.imageSmoothingEnabled=true;
        if(hud&&hud.naturalWidth)ctx.drawImage(layer(hud,page.face,images[page.portrait],style),r.x,y,r.w,h);
        else{ctx.fillStyle=style.fill;ctx.fillRect(r.x,y,r.w,h);ctx.strokeStyle=style.colors.gold;ctx.lineWidth=2;ctx.strokeRect(r.x+1,y+1,r.w-2,h-2);}
        if(open<1||view.closing)return;
        const block=(page.speaker?style.nameHeight:0)+page.lines.length*style.lineHeight,x=r.x+page.x;
        let top=r.y+Math.round((r.h-block)/2);
        ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.shadowColor='rgba(0,0,0,0.85)';ctx.shadowOffsetX=ctx.shadowOffsetY=1.5;ctx.shadowBlur=0;
        if(page.speaker){ctx.font=style.nameFont;ctx.fillStyle=style.colors.gold;ctx.fillText(page.speaker,x,top+22);top+=style.nameHeight;}
        ctx.font=style.font;
        let left=view.revealed;
        page.lines.forEach((line,i)=>{
            const baseline=top+i*style.lineHeight+Math.round(style.lineHeight*.74);
            let count=Math.max(0,left);left-=Array.from(line.text).length+1;
            for(const run of line.runs){
                if(count<=0)break;
                const chars=Array.from(run.text);ctx.fillStyle=style.colors[run.color];
                ctx.fillText(chars.slice(0,count).join(''),x+run.dx,baseline);count-=chars.length;
            }
        });
        if(view.complete){
            const tx=r.x+(page.indicator??r.w-style.padX-14),ty=r.y+r.h-30+Math.round(2*Math.sin((view.time||0)*4));
            ctx.fillStyle=style.colors.gold;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx+12,ty);ctx.lineTo(tx+6,ty+9);ctx.closePath();ctx.fill();
        }
    }finally{ctx.restore();}
}
return Object.freeze({STYLE,EDGE,SIDES,layout,draw,balance});
});
