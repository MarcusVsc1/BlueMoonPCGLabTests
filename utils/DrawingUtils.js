function desenhaDisp() {
    ctx.save();
    ctx.translate(this.x, this.y);
    var F = Math.floor(this.frame);
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        144 * this.imgX + (F % 3) * 48,
        192 * this.imgY + this.direcao * 48 + 1,
        48,
        48,
        -this.w + 5,
        -this.h,
        30,
        30,
    );

    ctx.restore();
}

function desenhaTiro() {
    ctx.save();
    ctx.translate(this.x, this.y);
    var F = Math.floor(this.frame);
    ctx.globalAlpha = this.opacity <= 1 && this.opacity >= 0 ? this.opacity : 0
    if (this.toggled) { ctx.globalAlpha = 0.5 }
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        144 * this.imgX + (F % 3) * 48,
        192 * this.imgY + this.direcao * 48 + 1,
        48,
        48,
        -16 - this.scene.cameraX,
        -16 - this.scene.cameraY,
        32,
        32,
    );

    ctx.restore();
}

//direcao => 0: baixo 1: esquerda, 2: direita, 3: cima
function desenhaEspada() {
    if (this._collisionExpired || !CollisionSystem.swordPose(this)) return;
    ctx.save();
    ctx.translate(this.x - this.scene.cameraX, this.y - this.scene.cameraY);
    const offset = this.renderOffsetSword || { x: 0, y: 0 };
    ctx.drawImage(this.scene.assets.img(this.imagem),
        144 * this.imgX, 192 * this.imgY + this.direcao * 48 - 1, 48, 48,
        -12.5 + offset.x, -12.5 + offset.y, 25, 25);
    ctx.restore();
    globalThis.BMAdventureFlames?.over(ctx, this);
}

//desenha o chefe 1. necessário pelo tamanho e pelo esquema da imagem do chefe, que são diferentes dos outros sprites
function desenharChefe(ctx) {

    ctx.save();
    ctx.fillStyle = "midnightblue";

    ctx.translate(this.x, this.y);
    if (this.imune > 0 && this.atingido <= 0) {
        ctx.globalAlpha = 0.5 * Math.cos(60 * this.imune);
    }

    var F = Math.floor(this.frame);
    if (this.charStop > 0) { F = 0; }
    if (this.vx == 0 && this.vy == 0) { F = 0; }
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        (F % 3) * 96,
        96 * this.imgY,
        96,
        96,
        -this.w - 2,
        -this.h - 12,
        48,
        48,
    );

    ctx.restore();
    ctx.globalAlpha = 1.0;

};

function desenharChave() {
    ctx.save();
    ctx.translate(this.x, this.y);
    var F = Math.floor(this.frame) * 2;
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        (F % 24) * this.spriteSize,
        0,
        this.spriteSize,
        this.spriteSize,
        - this.w / 2 - cena1.cameraX,
        - this.h / 2 - cena1.cameraY,
        32,
        32,
    );

    ctx.restore();
}

function desenharPorta() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        96 * this.imgX,
        0,
        32,
        32,
        - this.w / 2 - cena1.cameraX,
        - this.h / 2 - cena1.cameraY,
        32,
        32,
    );

    ctx.restore();
}

// Flutuacao visual dos colecionaveis: amplitude 3.8 px, velocidade 0.005 rad/ms.
function bmFloatOffset() {
    return 3.8 * Math.sin(0.005 * Date.now());
}

// 15E.1: tesouro centrado em (x, y) de tela; so o desenho flutua. still = dentro do bau.
const BM_TREASURE_SCALE = 1.5; // escala apenas visual dos PNGs 24x24
function bmDesenharTesouro(c, assets, name, x, y, still) {
    const image = assets?.img(name);
    if (!image) return;
    c.save();
    c.imageSmoothingEnabled = false;
    const size = 24 * BM_TREASURE_SCALE;
    c.drawImage(image, x - size / 2, y - size / 2 + (still ? 0 : bmFloatOffset()), size, size);
    c.restore();
}

function desenharColecionavel() {
    const offsetY = bmFloatOffset();

    ctx.save();
    ctx.translate(this.x, this.y + offsetY); // Adiciona offsetY ao y
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        this.spriteSize * this.imgX,
        0,
        this.spriteSize,
        this.spriteSize,
        -this.w / 2 - cena1.cameraX,
        -this.h / 2 - cena1.cameraY,
        24,
        24
    );

    ctx.restore();
}

function desenharAlavanca() {
    ctx.save();
    ctx.translate(this.x, this.y); // Adiciona offsetY ao y
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        this.spriteSize * this.imgX,
        this.spriteSize * 2 * this.toggled + this.spriteSize * 4 * this.imgY,
        this.spriteSize,
        this.spriteSize,
        -12 - cena1.cameraX,
        -12 - cena1.cameraY,
        24,
        24
    );

    ctx.restore();
}

function desenharCelulas(cells, fillStyle) {
    ctx.fillStyle = fillStyle;
    cells.forEach(element => {
        ctx.fillRect(element.x * 32 - cena1.cameraX, element.y * 32 - cena1.cameraY, 32, 32);
    });
}

// BM_DARKROOM_SOFT_V1: mascara separada do canvas do jogo.
const BMDarkRoom = (() => {
    let layer, mask;
    const black = 'rgba(0,0,0,1)', clear = 'rgba(0,0,0,0)';
    function area(room, scene) {
        if (!room?.cells?.length) return null;
        const z = scene.map?.SIZE || 32;
        const x0 = room.cells[0].x * z, y0 = room.cells[0].y * z;
        const w = room.roomWidth * z, h = room.roomHeight * z;
        return [x0,y0,w,h].every(Number.isFinite) && w>0 && h>0 ? {x0,y0,w,h,z} : null;
    }
    function light({x0,y0,w,h,z}, pc) {
        if (pc && pc.x>=x0 && pc.x<=x0+w && pc.y>=y0 && pc.y<=y0+h)
            return {x:pc.x-2,y:pc.y-4,inner:z,radius:z*1.5};
        return null;
    }
    function reveals(room, scene, position) {
        const bounds = area(room,scene), glow = bounds && light(bounds,scene.pc);
        return !!glow && Math.hypot(position.x-glow.x,position.y-glow.y) < glow.radius;
    }
    function draw(room, scene) {
        if (!scene?.ctx || !scene.pc) return;
        const bounds = area(room,scene);
        if (!bounds) return;
        const {x0,y0,w,h,z} = bounds, ctx = scene.ctx, feather = z/2;
        const x = x0 - scene.cameraX, y = y0 - scene.cameraY;
        const left = Math.max(0, Math.floor(x - feather)), top = Math.max(0, Math.floor(y - feather));
        const right = Math.min(ctx.canvas.width, Math.ceil(x + w + feather));
        const bottom = Math.min(ctx.canvas.height, Math.ceil(y + h + feather));
        if (right <= left || bottom <= top) return;
        if (!layer) { layer = document.createElement('canvas'); mask = layer.getContext('2d'); }
        const bw = right-left, bh = bottom-top;
        // Uma unica superficie reutilizada; tamanho limitado a viewport.
        if (layer.width < bw || layer.height < bh) {
            layer.width = Math.max(bw,layer.width); layer.height = Math.max(bh,layer.height);
        }
        mask.setTransform(1,0,0,1,0,0);
        mask.globalAlpha = 1;
        mask.globalCompositeOperation = 'source-over';
        mask.clearRect(0,0,bw,bh);
        const a = x-left, b = y-top, c = a+w, d = b+h;
        mask.fillStyle = black;
        mask.fillRect(a,b,w,h);
        function strip(x1,y1,x2,y2,rx,ry,rw,rh) {
            const g = mask.createLinearGradient(x1,y1,x2,y2);
            g.addColorStop(0,black); g.addColorStop(0.5,'rgba(0,0,0,0.5)'); g.addColorStop(1,clear);
            mask.fillStyle = g; mask.fillRect(rx,ry,rw,rh);
        }
        strip(a,b,a-feather,b,a-feather,b,feather,h);
        strip(c,b,c+feather,b,c,b,feather,h);
        strip(a,b,a,b-feather,a,b-feather,w,feather);
        strip(a,d,a,d+feather,a,d,w,feather);
        for (const [cx,cy,rx,ry] of [[a,b,a-feather,b-feather],[c,b,c,b-feather],[a,d,a-feather,d],[c,d,c,d]]) {
            const g = mask.createRadialGradient(cx,cy,0,cx,cy,feather);
            g.addColorStop(0,black); g.addColorStop(0.5,'rgba(0,0,0,0.5)'); g.addColorStop(1,clear);
            mask.fillStyle = g; mask.fillRect(rx,ry,feather,feather);
        }
        const glow = light(bounds,scene.pc);
        if (glow) {
            const cx = glow.x-scene.cameraX-left, cy = glow.y-scene.cameraY-top, {inner,radius} = glow;
            const gradient = mask.createRadialGradient(cx,cy,inner,cx,cy,radius);
            gradient.addColorStop(0,black); gradient.addColorStop(1,clear);
            mask.globalCompositeOperation = 'destination-out';
            mask.fillStyle = gradient;
            mask.fillRect(cx-radius,cy-radius,radius*2,radius*2);
            mask.globalCompositeOperation = 'source-over';
        }
        ctx.save();
        try {
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(layer,0,0,bw,bh,left,top,bw,bh);
        } finally { ctx.restore(); }
    }
    return Object.freeze({draw,reveals});
})();
function preencherComPreto(room) {
    BMDarkRoom.draw(room, cena1);
}

// BM_RUNE_SEALS_V1: apenas renderização; os identificadores e as coordenadas lógicas são mantidos.
function bmDrawRuneTile(sprite, ctx, key, offset) {
    const scene = sprite.scene;
    const img = scene.assets.img(key);
    ctx.save();
    try {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, Math.round(sprite.x - scene.cameraX - offset), Math.round(sprite.y - scene.cameraY - offset), 32, 32);
    } finally { ctx.restore(); }
}
function desenharQuadradoComX(ctx) {
    bmDrawRuneTile(this, ctx, 'runeSeal', 0);
}
// BM_RUNE_SLIDE_V2: posicao visual nao modifica o sprite nem o mapa.
function desenharCaixa(ctx) {
    const pos=CollisionSystem.runeSlidePosition(this);
    const scene=this.scene;
    const key=!this._bmRuneSlide && this.props.placed ? 'runeBlockOn' : 'runeBlockOff';
    ctx.save();
    try {
        ctx.imageSmoothingEnabled=false;
        // BM_RUNE_FX_V3: efeitos em coordenadas da camera, sem RNG ou estado de colisao.
        const px=Math.round(pos.x-scene.cameraX), py=Math.round(pos.y-scene.cameraY);
        const slide=this._bmRuneSlide;
        const alpha=ctx.globalAlpha;
        if(slide) {
            const t=Math.min(1,Math.max(0,slide.elapsed/slide.duration));
            const dx=Math.sign(this.x-slide.x),dy=Math.sign(this.y-slide.y);
            ctx.fillStyle='#a7a5a0';
            for(let i=0;i<6;i++) {
                const spread=(i-2.5)*4;
                const back=13+7*t+(i%3)*2;
                ctx.globalAlpha=alpha*.34*Math.sin(Math.PI*t)*(1-i*.08);
                ctx.fillRect(Math.round(px-dx*back-dy*spread),Math.round(py-dy*back+dx*spread+5),i%2+1,i%2+1);
            }
        } else if(this.props.placed) {
            const pulse=.5+.5*Math.sin((this._bmRunePulse||0)*Math.PI*2/2.4);
            const glow=ctx.createRadialGradient(px,py,4,px,py,21);
            glow.addColorStop(0,'rgba(90,190,255,0.30)');
            glow.addColorStop(.68,'rgba(90,190,255,0.15)');
            glow.addColorStop(1,'rgba(90,190,255,0)');
            ctx.globalAlpha=alpha*(.6+.4*pulse);ctx.fillStyle=glow;
            ctx.fillRect(px-21,py-21,42,42);
        }
        ctx.globalAlpha=alpha;
        ctx.drawImage(scene.assets.img(key),px-16,py-16,32,32);
        if(!slide && this.props.placed) {
            const pulse=.5+.5*Math.sin((this._bmRunePulse||0)*Math.PI*2/2.4);
            ctx.globalAlpha=alpha*(.15+.20*pulse);ctx.fillStyle='#a0e6ff';
            ctx.fillRect(px-1,py-17,2,2);ctx.fillRect(px-17,py-1,2,2);
            ctx.fillRect(px+15,py-1,2,2);ctx.fillRect(px-1,py+15,2,2);
        }
    } finally {ctx.restore();}
}
function desenharEspinho() {
    ctx.save();
    ctx.translate(this.x, this.y);
    const drawSize = 24;
    // Adventure spikes use the center of the logical tile, not its top-left.
    const adventure = this._bmAdventureSpikeGroup !== undefined;
    const halfW = adventure ? drawSize / 2 : this.w / 2;
    const halfH = adventure ? drawSize / 2 : this.h / 2;
    ctx.drawImage(
        this.scene.assets.img(this.imagem),
        this.spriteSize * this.imgX,
        this.spriteSize * 3 * this.toggled + this.spriteSize * 4 * this.imgY,
        this.spriteSize,
        this.spriteSize,
        -halfW - cena1.cameraX,
        -halfH - cena1.cameraY,
        drawSize,
        drawSize
    );

    ctx.restore();
}
// BM_RUNE_COMPLETE_V4: estado pertence ao puzzle; nenhuma entidade temporaria nem RNG.
const BMRuneComplete = (() => {
    const duration=1.5, dissolveEnd=1;
    const clamp=t=>Math.max(0,Math.min(1,t));
    const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
    function begin(scene,puzzle) {
        if(puzzle._bmRuneComplete) return;
        puzzle._bmRuneComplete={age:0,released:false};
        scene.assets.play('runecomplete');
    }
    function advance(scene,puzzle,dt) {
        const state=puzzle._bmRuneComplete;
        state.age=Math.min(duration,state.age+(Number.isFinite(dt)?Math.max(0,dt):0));
        if(!state.released && state.age+1e-7>=dissolveEnd) {
            // Mesma limpeza da sala feita pela V3; agora coincide com a dissipacao.
            for(const cell of puzzle.room.cells) {
                const tile=CollisionSystem.tile(scene.map,cell.x,cell.y);
                if(tile) tile.tipo=0;
            }
            state.released=true;
            // Resolve the preview on the same cleared floor used for delivery.
            if(puzzle.rewardPreview) state.rewardPreview=puzzle.rewardPreview(scene);
        }
        return state.age+1e-7>=duration;
    }
    function wallFades(scene) {
        const fades=new Map();
        for(const puzzle of scene.sokobans || []) {
            const state=puzzle._bmRuneComplete;
            if(!state || state.released || state.age<.6) continue;
            const fade=1-smooth((state.age-.6)/.4);
            for(const cell of puzzle.room.cells) {
                const tile=CollisionSystem.tile(scene.map,cell.x,cell.y);
                if(tile && [6,11,12].includes(tile.tipo)) fades.set(tile,fade);
            }
        }
        return fades;
    }
    function draw(scene,puzzle) {
        const ctx=scene.ctx, state=puzzle._bmRuneComplete;
        if(!state) {
            for(const goal of puzzle.goals) goal.desenhar(ctx);
            for(const box of puzzle.boxes) box.desenhar(ctx);
            return;
        }
        const t=state.age, alpha=ctx.globalAlpha;
        const fade=1-smooth((t-.6)/.4);
        const reward=state.rewardPreview??puzzle.collectible;
        const anchor=reward??puzzle.rewardAnchor;
        const rx=anchor?.x-scene.cameraX,ry=anchor?.y-scene.cameraY;
        ctx.save();
        try {
            if(fade>0) {
                ctx.globalAlpha=alpha*fade;
                for(const goal of puzzle.goals) goal.desenhar(ctx);
                for(const box of puzzle.boxes) box.desenhar(ctx);
                // Pulsacao comum a todos os blocos, sem alterar o desenho normal.
                const pulse=t<.3 ? smooth(t/.3) : .55+.45*Math.cos((t-.3)*Math.PI/.3);
                ctx.globalAlpha=alpha*fade*(.18+.32*pulse);
                ctx.fillStyle='#9ee8ff';
                for(const box of puzzle.boxes) {
                    const x=Math.round(box.x-scene.cameraX),y=Math.round(box.y-scene.cameraY);
                    const r=16+Math.round(3*pulse);
                    ctx.fillRect(x-r,y-r,r*2,2);ctx.fillRect(x-r,y+r-2,r*2,2);
                    ctx.fillRect(x-r,y-r,2,r*2);ctx.fillRect(x+r-2,y-r,2,r*2);
                }
            }
            // Particulas com trajetorias deterministicas: saem dos blocos e convergem.
            if(t>=.6 && t<1.45 && Number.isFinite(rx) && Number.isFinite(ry)) {
                ctx.fillStyle='#9ee8ff';
                puzzle.boxes.forEach((box,i)=>{
                    const x=box.x-scene.cameraX,y=box.y-scene.cameraY;
                    for(let j=0;j<8;j++) {
                        const u=clamp((t-.6-j*.021)/.69);
                        const a=(i*8+j)*2.39996323;
                        const spread=Math.sin(Math.PI*u)*22;
                        const q=smooth(u);
                        ctx.globalAlpha=alpha*Math.sin(Math.PI*u)*.86;
                        ctx.fillRect(Math.round(x+(rx-x)*q+Math.cos(a)*spread),Math.round(y+(ry-y)*q+Math.sin(a)*spread),j%3===0?3:2,j%3===0?3:2);
                    }
                });
            }
            if(t>=1 && Number.isFinite(rx) && Number.isFinite(ry)) {
                const p=smooth((t-1)/.5);
                const glow=ctx.createRadialGradient(rx,ry,2,rx,ry,25);
                glow.addColorStop(0,'rgba(156,230,255,.65)');glow.addColorStop(1,'rgba(156,230,255,0)');
                ctx.globalAlpha=alpha*Math.sin(Math.PI*p)*.7;ctx.fillStyle=glow;
                ctx.fillRect(rx-25,ry-25,50,50);
                // Cópia somente para desenhar: preserva identidade e inventario do original.
                if(reward) {
                    const preview=Object.create(reward);
                    preview.scene=scene;
                    ctx.globalAlpha=alpha*p;
                    if(typeof preview.desenhar==='function') preview.desenhar(ctx);
                }
            }
        } finally {ctx.restore();}
    }
    return Object.freeze({begin,advance,draw,wallFades});
})();
