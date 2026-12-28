function Grid(modelo) {
    exemplo = {
        cells: [],
        LINES: 32,
        COLUMNS: 32,
        SIZE: 32,
        assets: undefined
    }
    Object.assign(this, exemplo, modelo);
    for (var c = 0; c < this.COLUMNS; c++) {
        this.cells[c] = [];
        for (var l = 0; l < this.LINES; l++) {
            if (c === 0 || l === 0 || c === 49 || l === 49) {
                exemplo.cells[c][l] = { tipo: 6 };
            } else {
                exemplo.cells[c][l] = { tipo: 0 };
            }
        }
    }
    if (modelo.m) {
        for (var c = 0; c < this.COLUMNS; c++) {
            for (var l = 0; l < this.LINES; l++) {
                this.cells[c][l] = { tipo: modelo.m[l][c] };
            }
        }
    }
}

// BlueMoon - autotile visual A2/A4-top, 24px por quadrante, 48px por tile fonte.
// Nenhum tipo de celula e alterado. A tabela e calculada a partir dos vizinhos.
// BM_AUTOTILE_CONECTIVIDADE_V1 - continuidade visual de paredes/buracos e barreiras de arena.
// Mantem as celulas originais; apenas a renderizacao e a leitura visual de vizinhos mudam.
// BM_AUTOTILE_CONECTIVIDADE_V2 - continuidade visual de paredes/buracos e barreiras de arena.
// Mantem as celulas originais; apenas a renderizacao e a leitura visual de vizinhos mudam.
const BMAutoTile = (() => {
    const dirs = [[0,-1],[1,0],[0,1],[-1,0],[-1,-1],[1,-1],[1,1],[-1,1]];
    const cardinals = dirs.slice(0,4);
    const cornerPairs = [[0,1],[1,2],[2,3],[3,0]];
    // BM_HOLE_GEOMETRY_V1: buraco movel tem textura propria, mas nao muda a geometria estrutural.
    const isStructuralVoid = t => t === -1 || t === 9;
    const isHole = t => t === 8 || isStructuralVoid(t);
    const type = (g,x,y) => g.cells[x]?.[y]?.tipo;
    const walk = t => [0,1,2,3,3.5,4,5,7,8,10].includes(t) || (t > 5 && t < 6);
    const wallVisual = t => t === 13 ? 6 : (t === 6 || t === 11 ? t : null);
    const has = (mask,i) => (mask & (1 << i)) !== 0;

    // Cada quadrante possui 5 possibilidades: canto exterior, aresta vertical,
    // aresta horizontal, canto interior, e interior cheio. Diagonal importa
    // somente quando as duas direcoes cardinais estao conectadas.
    const corners = [
        [0,3,4, 0,2, 2,2, 0,4, 2,0, 2,4], // superior esquerdo
        [0,1,5, 3,2, 1,2, 3,4, 3,0, 1,4], // superior direito
        [2,3,7, 0,5, 2,5, 0,3, 2,1, 2,3], // inferior esquerdo
        [2,1,6, 3,5, 1,5, 3,3, 3,1, 1,3]  // inferior direito
    ];
    const recipes = Array.from({length:256},(_,mask)=>corners.map(q=>{
        const v=has(mask,q[0]),h=has(mask,q[1]),d=has(mask,q[2]);
        const k=!v&&!h?3:!v?5:!h?7:!d?9:11;
        return [q[k]*24,q[k+1]*24];
    }));

    // Duas etapas locais e deterministicas. Nao ha busca recursiva,
    // nem cache persistente que sobreviva a mudancas do mapa.
    function baseType(g,x,y) {
        const raw=type(g,x,y);
        return raw===13 ? 6 : raw;
    }
    function cornerType(g,x,y,read) {
        const raw=baseType(g,x,y);
        if(raw!==9) return raw;
        let match=0;
        for(const [a,b] of cornerPairs) {
            const [ax,ay]=cardinals[a], [bx,by]=cardinals[b];
            // Teste barato primeiro: sem piso diagonal, nao ha canto.
            if(!walk(type(g,x+ax+bx,y+ay+by))) continue;
            const wa=wallVisual(read(g,x+ax,y+ay));
            if(!wa || wa!==wallVisual(read(g,x+bx,y+by))) continue;
            if(match && match!==wa) return 9;
            match=wa;
        }
        return match || 9;
    }
    function firstPass(g,x,y) { return cornerType(g,x,y,baseType); }
    function visualType(g,x,y) {
        const first=firstPass(g,x,y);
        return first!==9 ? first : cornerType(g,x,y,firstPass);
    }

    function maskFor(g,x,y,t){
        let mask=0;
        for(let i=0;i<dirs.length;i++){
            const [dx,dy]=dirs[i],n=visualType(g,x+dx,y+dy);
            if(t===8?n===8:isStructuralVoid(t)?(isStructuralVoid(n)||n===undefined):n===t)mask|=1<<i;
        }
        return mask;
    }

    // BM_AUTOTILE_TEXTURE_CACHE_V1: montar tiles a 1:1, sem interpolar o atlas.
    // Cache por imagem e receita, nunca por posicao do mapa ou camera.
    const tileTextures=new WeakMap();
    function cachedTexture(ctx,img,key,parts){
        if(!img || (typeof img!=='object' && typeof img!=='function') || img.complete===false) return null;
        const w=img.naturalWidth ?? img.width, h=img.naturalHeight ?? img.height;
        if(!(w>0 && h>0)) return null;
        // Se a mesma instancia de Image trocar de URL, invalidar o cache.
        const stamp=(img.currentSrc || img.src || '')+'|'+w+'x'+h;
        let bucket=tileTextures.get(img);
        if(!bucket || bucket.stamp!==stamp){bucket={stamp,tiles:new Map()};tileTextures.set(img,bucket);}
        if(bucket.tiles.has(key))return bucket.tiles.get(key);
        const doc=ctx.canvas?.ownerDocument || (typeof document!=='undefined' ? document : null);
        const tile=doc ? doc.createElement('canvas') : typeof OffscreenCanvas!=='undefined' ? new OffscreenCanvas(48,48) : null;
        if(!tile)return null;
        tile.width=48;tile.height=48;
        const tc=tile.getContext('2d');
        if(!tc)return null;
        tc.imageSmoothingEnabled=false;
        for(const [sx,sy,size,tx,ty] of parts){
            if(sx<0||sy<0||sx+size>w||sy+size>h)return null;
            tc.drawImage(img,sx,sy,size,size,tx,ty,size,size);
        }
        bucket.tiles.set(key,tile);
        return tile;
    }
    function paintTexture(ctx,img,key,parts,dx,dy,z){
        const tile=cachedTexture(ctx,img,key,parts);
        if(tile){ctx.drawImage(tile,dx,dy,z,z);return;}
        // Fallback para a inicializacao dos assets/contextos sem Canvas auxiliar.
        for(const [sx,sy,size,tx,ty] of parts){
            ctx.drawImage(img,sx,sy,size,size,dx+tx*z/48,dy+ty*z/48,size*z/48,size*z/48);
        }
    }
    const singles=new Map([[408,504],[384,432],[480,288],[480,432]].map(([sx,sy])=>{
        const key='s:'+sx+','+sy;return [key,[[sx,sy,48,0,0]]];
    }));
    function paintSingle(ctx,img,sx,sy,dx,dy,z){
        const key='s:'+sx+','+sy;
        paintTexture(ctx,img,key,singles.get(key),dx,dy,z);
    }
    // Receitas equivalentes compartilham a mesma textura (47 formas canonicas).
    const tileRecipes=[[384,432],[480,288],[480,432]].map(([ox,oy])=>recipes.map(r=>({
        key:'q:'+ox+','+oy+':'+r.map(q=>q.join(',')).join(';'),
        parts:r.map(([sx,sy],i)=>[ox+sx,oy+sy,24,(i%2)*24,(i>>1)*24])
    })));

    // BM_ABYSS_AUTOTILE_V1: metadados exclusivamente visuais. Nao modifica tipo ou colisao.
    // O gerador futuro deve marcar as celulas com bmAbyssTerrain = 'floor' ou 'pit'.
    const abyssTerrain=(g,x,y)=>g.cells[x]?.[y]?.bmAbyssTerrain;
    function abyssMask(g,x,y){
        let mask=0;
        for(let i=0;i<dirs.length;i++){
            const [ox,oy]=dirs[i];
            if(abyssTerrain(g,x+ox,y+oy)==='pit') mask|=1<<i;
        }
        return mask;
    }
    const abyssFloorParts=[[96,288,48,0,0]];
    const abyssIsolatedParts=[[384,288,48,0,0]];
    const abyssRecipes=recipes.map(r=>({
        key:'abyss:q:'+r.map(q=>q.join(',')).join(';'),
        parts:r.map(([sx,sy],i)=>[384+sx,288+sy,24,(i%2)*24,(i>>1)*24])
    }));
    const abyssArt=(ctx,img,mask)=>{const r=abyssRecipes[mask];return (mask&15)===0?cachedTexture(ctx,img,'abyss:isolated',abyssIsolatedParts):cachedTexture(ctx,img,r.key,r.parts);};
    function drawAbyss(g,ctx,scene,x,y,img){
        const terrain=abyssTerrain(g,x,y);
        if(terrain!=='floor' && terrain!=='pit') return false;
        const z=g.SIZE,dx=x*z-scene.cameraX,dy=y*z-scene.cameraY;
        if(Number.isFinite(scene.w)&&Number.isFinite(scene.h)&&scene.w>0&&scene.h>0&&
            (dx+z<=0||dy+z<=0||dx>=scene.w||dy>=scene.h)) return true;
        // 15H.2.2: rooms with a narrowed surface draw their own pre-built layer.
        if(g.bmAbyssSurface?.draw(ctx,img,abyssArt,x,y,dx,dy,z,globalThis.BMAdventureArchitectureRuntime?.floor(scene))) return true;
        // O piso permanece sob as bordas transparentes do abismo, nao sob o vazio opaco.
        // Isolado usa o quadro completo; os demais usam os quadrantes canonicos A2.
        paintTexture(ctx,img,'abyss:floor',abyssFloorParts,dx,dy,z);
        if(terrain==='pit'){
            const mask=abyssMask(g,x,y);
            if((mask&15)===0) paintTexture(ctx,img,'abyss:isolated',abyssIsolatedParts,dx,dy,z);
            else {
                const recipe=abyssRecipes[mask];
                paintTexture(ctx,img,recipe.key,recipe.parts,dx,dy,z);
            }
        }
        return true;
    }
    function draw(g,ctx,scene,x,y,img){
        if(drawAbyss(g,ctx,scene,x,y,img)) return true;
        const raw=type(g,x,y);
        if(raw!==6&&raw!==11&&raw!==13&&!isHole(raw))return false;
        const z=g.SIZE,dx=x*z-scene.cameraX,dy=y*z-scene.cameraY;
        if(Number.isFinite(scene.w)&&Number.isFinite(scene.h)&&scene.w>0&&scene.h>0&&
            (dx+z<=0||dy+z<=0||dx>=scene.w||dy>=scene.h))return true;
        const t=visualType(g,x,y);
        const ox=isHole(t)?384:480,oy=isHole(t)?432:t===6?288:432;
        const mask=maskFor(g,x,y,t);

        // Fundo externo: mantenha preto puro apenas em vazio livre.
        // Se houver parede adjacente, desenhe a borda correspondente para
        // preservar a face inferior das paredes e a continuidade nos cantos.
        if(isHole(t)&&mask===255){
            paintSingle(ctx,img,408,504,dx,dy,z);return true;
        }

        if((mask&15)===0){paintSingle(ctx,img,ox,oy,dx,dy,z);return true;}
        const recipe=tileRecipes[isHole(t)?0:t===6?1:2][mask];
        paintTexture(ctx,img,recipe.key,recipe.parts,dx,dy,z);
        return true;
    }

    // BM_ADVENTURE_LAVA_AUTOTILE_V1: purely visual overlay on the native floor.
    const lavaRecipes=Array.from({length:3},(_,frame)=>recipes.map(r=>({
        key:'lava:q:'+frame+':'+r.map(q=>q.join(',')).join(';'),
        parts:r.map(([sx,sy],i)=>[frame*96+sx,sy,24,(i%2)*24,(i>>1)*24])
    })));
    // Fixed frame of the original overlay, recolored once; retain every alpha byte.
    const drainedAtlases=new WeakMap();
    function drainedAtlas(ctx,img){
        const stamp=img.currentSrc||img.src||'';
        const old=drainedAtlases.get(img);if(old?.stamp===stamp)return old.canvas;
        const doc=ctx.canvas?.ownerDocument||(typeof document!=='undefined'?document:null);
        const canvas=doc?doc.createElement('canvas'):typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(96,144):null;
        if(!canvas)return null;canvas.width=96;canvas.height=144;
        const c=canvas.getContext('2d');if(!c)return null;c.imageSmoothingEnabled=false;
        c.drawImage(img,0,0,96,144,0,0,96,144);
        try{const p=c.getImageData(0,0,96,144),d=p.data;
            for(let i=0;i<d.length;i+=4){const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;
                d[i]=Math.round(46+84*l);d[i+1]=Math.round(27+52*l);d[i+2]=Math.round(17+33*l);
            }c.putImageData(p,0,0);
        }catch(e){ // Tainted canvas: tint only the existing alpha, never the floor rectangle.
            c.globalCompositeOperation='source-atop';c.fillStyle='rgba(75,43,25,0.92)';c.fillRect(0,0,96,144);c.globalCompositeOperation='source-over';
        }
        drainedAtlases.set(img,{stamp,canvas});return canvas;
    }
    function drawLava(g,ctx,scene,x,y,floor){
        if(scene._bmMode!=='adventure')return false;
        const wet=type(g,x,y)===5,drained=(a,b)=>globalThis.BMAdventureLavaRuntime?.isDrainedCell(g,scene,a,b)===true;
        if(!wet&&!drained(x,y))return false;
        const atlas=g.assets.img('adventureLavaOverlay');
        if(!atlas||atlas.complete===false||(atlas.naturalWidth??atlas.width)!==288||(atlas.naturalHeight??atlas.height)!==144)return false;
        const z=g.SIZE,dx=x*z-scene.cameraX,dy=y*z-scene.cameraY;
        if(Number.isFinite(scene.w)&&Number.isFinite(scene.h)&&scene.w>0&&scene.h>0&&
            (dx+z<=0||dy+z<=0||dx>=scene.w||dy>=scene.h))return true;
        if(!globalThis.BMAdventureSokobanFloor?.drawBase(g,ctx,scene,x,y)&&floor)ctx.drawImage(floor,96,144,48,48,dx,dy,z,z);
        let mask=0;for(let i=0;i<dirs.length;i++){const [ox,oy]=dirs[i];if(wet?type(g,x+ox,y+oy)===5:drained(x+ox,y+oy))mask|=1<<i;}
        const now=typeof performance!=='undefined'?performance.now():Date.now();
        const frame=wet?Math.floor(now/200)%3:0;
        const overlay=wet?atlas:drainedAtlas(ctx,atlas);if(!overlay)return true;
        // The standard four outer quarters give a barely visible isolated pool.
        // Use the full 96x96 body scaled to one tile when no cardinal connects.
        if((mask&15)===0){ctx.drawImage(overlay,frame*96,48,96,96,dx,dy,z,z);return true;}
        const recipe=lavaRecipes[frame][mask];
        paintTexture(ctx,overlay,recipe.key,recipe.parts,dx,dy,z);
        return true;
    }
    return Object.freeze({draw,drawLava,maskFor,recipes,visualType});
})();;

Grid.prototype.desenhar = function (ctx, scene) {
    const bmRuneWallFades=BMRuneComplete.wallFades(scene); // BM_RUNE_COMPLETE_V4
    // BM_ARCHITECTURE_V1: camada arquitetonica do Aventura; as celulas que ela cobre nao sao redesenhadas.
    const architecture=globalThis.BMAdventureArchitectureRuntime?.begin(this,ctx,scene,bmRuneWallFades);
    //x e y na imagem
    var y = 0;
    var x = 0;

    var positionX = 0;
    var positionY = 0;
    for (var c = 0; c < this.COLUMNS; c++) {
        for (var l = 0; l < this.LINES; l++) {
            var standardTileset = this.assets.img("cenario");
            //posicao de parede
            var positionX = 0;
            var positionY = 0;
            // BM_AUTOTILE_V1: desenho apenas; as celulas continuam intactas.
            // BM_RUNE_COMPLETE_V4: piso aparece sob paredes internas, sem alterar autotile ou mapa durante o fade.
            const wallFade=bmRuneWallFades.get(this.cells[c][l]);
            if(wallFade!==undefined) {
                const dx=c*this.SIZE-scene.cameraX,dy=l*this.SIZE-scene.cameraY,z=this.SIZE;
                ctx.save();
                try {
                    const alpha=ctx.globalAlpha;
                    if(!globalThis.BMAdventureSokobanFloor?.drawBase(this,ctx,scene,c,l)&&!architecture)ctx.drawImage(standardTileset,96,144,48,48,dx,dy,z,z);
                    ctx.globalAlpha=alpha*wallFade;
                    if(architecture)architecture.wall(c,l);
                    else if(this.cells[c][l].tipo===12) ctx.drawImage(standardTileset,408,48,48,48,dx,dy,z,z);
                    else BMAutoTile.draw(this,ctx,scene,c,l,standardTileset);
                } finally {ctx.restore();}
                continue;
            }
            if (architecture?.covers(c,l)) continue;
            if (BMAutoTile.drawLava(this,ctx,scene,c,l,architecture?null:standardTileset)) continue;
            if (globalThis.BMAdventureSokobanFloor?.draw(this,ctx,scene,c,l)) continue;
            if (BMAutoTile.draw(this, ctx, scene, c, l, standardTileset)) continue;
            switch (this.cells[c][l].tipo) {
                case -1:
                    //fundo preto de buraco
                    y = 3;
                    x = 4;
                    positionX = 1;
                    positionY = 3;
                    break;
                case 0:
                    //chao
                    y = 1;
                    x = 1;
                    break;
                case 1:
                    //gelo
                    y = 3;
                    x = 0;
                    standardTileset = this.assets.img("dungeon");
                    break;
                case 2:
                    //piso frio
                    y = 2;
                    x = 0;
                    break;
                case 3:
                    //escada de pedra: direita
                    y = 0;
                    x = 6;
                    positionY = 2;
                    positionX = 4;
                    break;
                case 3.5:
                    //escada de pedra: esquerda
                    y = 0;
                    x = 6;
                    positionY = 2;
                    break;
                case 4:
                    //cascalho laranja e verde
                    y = 0;
                    x = 1;
                    break;
                case 5:
                    //lava
                    y = 0;
                    x = 0;
                    standardTileset = this.assets.img("lava");
                    break;
                case 5.1:
                    x = 2;
                    y = 3;
                    positionY = 2;
                    break;
                case 5.2:
                    x = 2;
                    y = 3;
                    positionY = 3;
                    break;
                case 5.3:
                    x = 2;
                    y = 3;
                    positionY = 4;
                    break;
                case 5.4:
                    x = 2;
                    y = 3;
                    positionY = 2;
                    positionX = 1;
                    break;
                case 5.5:
                    x = 2;
                    y = 3;
                    positionY = 3;
                    positionX = 1;
                    break;
                case 5.6:
                    x = 2;
                    y = 3;
                    positionY = 4;
                    positionX = 1;
                    break;
                case 5.7:
                    x = 2;
                    y = 3;
                    positionY = 2;
                    positionX = 2;
                    break;
                case 5.8:
                    x = 2;
                    y = 3;
                    positionY = 3;
                    positionX = 2;
                    break;
                case 5.9:
                    x = 2;
                    y = 3;
                    positionY = 4;
                    positionX = 2;
                    break;
                case 6:
                    //parede
                    y = 2;
                    x = 5;
                    break;
                case 7:
                    //chão bloqueado
                    y = 1;
                    x = 1;

                    break;
                case 8:
                    //buraco sombreado
                    y = 3;
                    x = 4;
                    positionX = 0;
                    positionY = 2;
                    break;
                case 9:
                    //fundo preto de buraco
                    y = 3;
                    x = 4;
                    positionX = 1;
                    positionY = 3;
                    break;
                case 10:
                    // Keep the original thematic floor under an Adventure stair grille.
                    y = globalThis.BMAdventureKeyDoorRuntime?.floor(scene,this,c,l) ? 1 : 0;
                    x = 1;
                    break;
                case 11:
                    // parede diferente
                    y = 3;
                    x = 5;
                    break;
                case 13: // BM_ARENA_VISUAL_V14: barreira de arena, recorte direto (528,432,48,48).
                    ctx.drawImage(this.assets.img("cenario"), 528, 432, 48, 48,
                        c * this.SIZE - scene.cameraX, l * this.SIZE - scene.cameraY,
                        this.SIZE, this.SIZE);
                    continue; // proxima celula: nao herdar o tile anterior.
                case 12:
                    //parede de blocos
                    y = 0;
                    x = 4;
                    positionX = 1;
                    positionY = 2;
                    break;
                default:
                    cor = "black";
            }
            ctx.drawImage(
                standardTileset,
                x * 24 * 4 + 24 * positionX,
                y * 36 * 4 + 24 * positionY,
                48,
                48,
                c * this.SIZE - scene.cameraX,
                l * this.SIZE - scene.cameraY,
                this.SIZE,
                this.SIZE
            );
            /*
            ctx.fillStyle = cor;
            ctx.fillRect(c * this.SIZE, l * this.SIZE, this.SIZE, this.SIZE);
            ctx.strokeStyle = "black";
            ctx.strokeRect(c * this.SIZE, l * this.SIZE, this.SIZE, this.SIZE);
            */
        }
    }
}