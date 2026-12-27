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

function columns(style,page,portrait){
    const r=style.rect,face=portrait&&portrait.naturalWidth?{x:18,y:r.h-6-style.portraitHeight,w:style.portraitHeight*portrait.naturalWidth/portrait.naturalHeight,h:style.portraitHeight}:null;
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
                face:col.face,x:col.x,width:col.width});
        }
    }
    ctx.restore();
    return result;
}

// Nine-slice com bordas repetidas (nunca esticadas), composto uma vez por janela.
const layers=new WeakMap();
function paintWindow(g,hud,style){
    const {w,h}=style.rect;
    g.fillStyle=style.fill;g.fillRect(3,3,w-6,h-6);
    const f=T.frames[style.frame],n=Math.round(f.w*style.ornament),s=Math.round(f.slice*style.ornament),m=n-2*s,cell=document.createElement('canvas');
    cell.width=cell.height=n;const cg=cell.getContext('2d');cg.imageSmoothingEnabled=true;cg.imageSmoothingQuality='high';cg.drawImage(hud,f.x,f.y,f.w,f.h,0,0,n,n);
    const d=(sx,sy,sw,sh,dx,dy)=>g.drawImage(cell,sx,sy,sw,sh,dx,dy,sw,sh);
    for(let a=s;a<w-s;a+=m){const k=Math.min(m,w-s-a);d(s,0,k,s,a,0);d(s,n-s,k,s,a,h-s);}
    for(let a=s;a<h-s;a+=m){const k=Math.min(m,h-s-a);d(0,s,s,k,0,a);d(n-s,s,s,k,w-s,a);}
    d(0,0,s,s,0,0);d(n-s,0,s,s,w-s,0);d(0,n-s,s,s,0,h-s);d(n-s,n-s,s,s,w-s,h-s);
}
// O retrato fica sob a moldura, por isso cada retrato tem sua própria camada.
function layer(hud,face,portrait,style){
    let cache=layers.get(hud);if(!cache){cache=new Map();layers.set(hud,cache);}
    const key=style.frame+':'+style.rect.w+'x'+style.rect.h+':'+(face?portrait.src:'');
    if(!cache.has(key)){
        const make=()=>{const c=document.createElement('canvas');c.width=style.rect.w;c.height=style.rect.h;return c;},back=make(),frame=make(),out=make(),g=out.getContext('2d');
        paintWindow(frame.getContext('2d'),hud,{...style,fill:'rgba(0,0,0,0)'});
        g.fillStyle=style.fill;g.fillRect(3,3,style.rect.w-6,style.rect.h-6);
        if(face){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(portrait,face.x,face.y,face.w,face.h);}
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
            const tx=r.x+r.w-style.padX-14,ty=r.y+r.h-30+Math.round(2*Math.sin((view.time||0)*4));
            ctx.fillStyle=style.colors.gold;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx+12,ty);ctx.lineTo(tx+6,ty+9);ctx.closePath();ctx.fill();
        }
    }finally{ctx.restore();}
}
return Object.freeze({STYLE,layout,draw,balance});
});
