function Sprite(params = {}) {
    var exemplo = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        h: 10,
        w: 10,
        a: 0,
        va: 0,
        vm: 0,
        w: 32,
        h: 32,
        imgX: 0,
        imgY: 0,
        direcao: 0,
        frame: 0,
        props: {},
        spCD: 0,
        swCD: 0,
        globalCD: 0,
        color: "blue",
        imune: 0,
        atirando: 0,
        comportar: undefined,
        scene: undefined,
        imagem: null,
        vidas: 1,
        maxVidas: this.vidas,
        lifebar: 23,
        mana: 5,
        charStop: 0,
        atingido: 0,
        atravessa: 0,
        ortogonal: 0,
        getCd: 0,
        cameraX: 0,
        cameraY: 0,
        standardSpd: 135,
        lavaImmunity: false,
        desaceleracao: 1,
        opacity: 1
    }
    Object.assign(this, exemplo, params);
    // Dimensoes fisicas e visuais independentes. Valores originais por padrao.
    this.collisionBox = { w: this.w, h: this.h, ...(params.collisionBox || {}) };
    this.hurtBox = { w: this.w, h: this.h, ...(params.hurtBox || {}) };
    this.renderOffset = { x: -this.w - 3.1, y: -this.h - 12, ...(params.renderOffset || {}) };
}
Sprite.prototype = new Sprite();
Sprite.prototype.constructor = Sprite;

Sprite.prototype.desenhar = function (ctx) {
    if(globalThis.BMAdventureCavernRuntime?.wade(this,ctx)) return; // BM_CAVERN_RUNTIME_V1: corpo em agua rasa
    if(this.props?.tipo==='pc' && BMAbyss.drawFalling(this,ctx)) return; // BM_ABYSS_FALL_V2
    this.cameraX = this.x - this.scene.cameraX
    this.cameraY = this.y - this.scene.cameraY
    ctx.save();
    // BM_CAMERA_PIXEL_V2: quantizar a ancora visual no mesmo referencial da camera.
    // Preserva x/y fisicos, cameraX/Y legados do sprite e offsets do desenho.
    if (this.props.tipo === "pc" && Number.isFinite(this.scene.w) && Number.isFinite(this.scene.h) && Number.isInteger(this.scene.cameraX) && Number.isInteger(this.scene.cameraY)) {
        const cx = this.scene.w / 2, cy = this.scene.h / 2;
        ctx.translate(cx + (Math.round(this.x - cx) - this.scene.cameraX),
                      cy + (Math.round(this.y - cy) - this.scene.cameraY));
    } else {
        ctx.translate(this.cameraX, this.cameraY);
    }
    // A suspended enemy keeps its hit timers, but a frozen blink or hurt face must not last the whole fight.
    const held = typeof CombatArena!=='undefined'&&CombatArena.suspended(this.scene,this);
    if (!held && this.imune > 0 && this.atingido <= 0) {
        ctx.globalAlpha = 0.5 * Math.cos(60 * this.imune);
    }
    if (this.lavaImmunity) { ctx.globalAlpha = 0.5 }
    var d = this.direcao;
    var img = this.imagem;
    // BM_WITCH_PHASE3_SKIN: somente a textura visual; identidade logica permanece bruxa.
    if (img === "bruxa" && this._bmWitch?.tier === 3) {
        const recolor = this.scene.assets.img("bruxav2");
        if (recolor && recolor.complete && recolor.naturalWidth > 0) img = "bruxav2";
    }
    var picX = this.imgX;
    var picY = this.imgY;

    // BLUEMOON_LAVA_TERRAIN_V1: expressao de dano sem parar a movimentacao nem alterar imune.
    const jelly = this.props.modelo === "slime" ? globalThis.BMAdventureSlimeView : null; // BM_SLIME_VIEW_V1
    if ((!held && !jelly && this.atingido > 0 && this.imune > 0) || (this.props.tipo === "pc" && this._bmLavaHit > 0)) {
        d = 0;
        img = "expressoes";
        picX = 0;
        picY = 1;
    }

    if (this.atravessa == 1) { ctx.globalAlpha = 0.5; }
    // BM_WITCH_AI_V1: fade da chefe, sem modificar a imunidade normal.
    if (this.imagem === "bruxa" && Number.isFinite(this._bmWitchAlpha)) ctx.globalAlpha = Math.max(0, ctx.globalAlpha) * this._bmWitchAlpha;

    var F = Math.floor(this.frame);
    if (this.vx == 0 && this.vy == 0 && this.props.tipo == "pc") { F = 1; }
    // Na trava comum a velocidade e zero; so a Maestria da espada anda (e anima o passo) durante o golpe.
    if (this.charStop > 0 && !(this.props.tipo == "pc" && (this.vx || this.vy))) { F = 0; }
    // LYRA_HD_RECORTE: escala do arquivo, nao do mundo.
    let sheet = this.scene.assets.img(img);
    const ratio = sheet.naturalWidth / 576;
    const hd = img === "hero" && Number.isInteger(ratio) && ratio > 1 && sheet.naturalHeight === 384 * ratio;
    const sourceScale = hd ? ratio : 1;
    if (hd) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
    }
    const bmSkeletonTint=img==='monster'&&this._bmAdventureVariant==='caveira-retorno';
    const bmNecroTint=img==='monster'&&this._bmAdventureVariant==='necromante-reanimacao';
    const bmOgreTint=img==='monster'&&this._bmAdventureVariant==='ogro-impacto';
    const bmImpTint=img==='monster'&&this._bmAdventureVariant==='diabinho-investida';
    const bmBatTint=img==='monster'&&this._bmAdventureVariant==='morcego-aceleracao';
    const bmPreviousFilter=ctx.filter;
    if(bmSkeletonTint)ctx.filter='hue-rotate(95deg) saturate(1.25)';
    if(bmNecroTint)ctx.filter='hue-rotate(245deg) saturate(1.5)';
    if(bmOgreTint)ctx.filter='hue-rotate(325deg) saturate(1.6)';
    if(bmImpTint)ctx.filter='hue-rotate(335deg) saturate(1.8)';
    if(bmBatTint)ctx.filter='hue-rotate(155deg) saturate(1.65)';
    const slime = jelly?.begin(ctx, this), size = this.renderSize ?? 30;
    if (slime) { F = slime.frame; if (slime.sheet) { sheet = slime.sheet; picX = picY = 0; } }
    ctx.drawImage(
        sheet,
        (144 * picX + (F % 3) * 48) * sourceScale,
        (192 * picY + d * 48 + (hd ? 0 : 1)) * sourceScale,
        48 * sourceScale,
        48 * sourceScale,
        this.renderOffset.x,
        this.renderOffset.y,
        size,
        size
    );
    if(bmSkeletonTint||bmNecroTint||bmOgreTint||bmImpTint||bmBatTint)ctx.filter=bmPreviousFilter||'none';
    if(bmNecroTint)globalThis.BMAdventureNecromancer?.drawBond(this,ctx);
    if(this.props.tipo == "npc") globalThis.BMAdventureFlames?.enemy(ctx,this); // Lamina flamejante: sobre o corpo, sob a barra de vida
    if (slime) jelly.end(ctx);
    if(this.props.tipo == "npc" && this.maxVidas > 1){
        const bar = slime?.bar ?? { x: -this.w, y: -this.h * 2.5 };
        ctx.fillStyle = "white";
        ctx.fillRect(bar.x,bar.y,this.lifebar,5);
        ctx.fillStyle = "red";
        ctx.fillRect(bar.x,bar.y,(this.lifebar*this.vidas)/this.maxVidas,5);
    }

    ctx.restore();
    ctx.globalAlpha = 1.0;
    if(this.props?.tipo==='pc') BMAbyss.drawDebug(this,ctx); // 15H.2.2: draws only with bmAdventureAbyssDebug=1

};

Sprite.prototype.mover = function (dt, combatDt = dt) {
    if (this.imune > 0 && this.atingido <= 0) {
        this.imune = this.imune - 1 * combatDt;
    }
    // Vitalidade: Lyra pode recuperar o movimento antes de `atingido` acabar; rosto e invulnerabilidade seguem iguais.
    const stunned = this.atingido > 0 && (globalThis.BMAdventureCombat?.stunned?.(this) ?? true);
    if (this.charStop <= 0 && !stunned) {
        if (this.atingido > 0) { this.atingido = this.atingido - 1 * combatDt; }
        if (this.ortogonal == 0) { this.moverOrtogonal(dt); }
        else this.moverCircular(dt);
    } else if (!stunned && globalThis.BMAdventureCombat?.swordMobility?.(this)) {
        // Maestria da espada: anda durante a trava do golpe, com as recargas paradas como nela (mesma cadencia).
        const { spCD, swCD, globalCD } = this;
        if (this.atingido > 0) { this.atingido = this.atingido - 1 * combatDt; }
        this.moverOrtogonal(dt);
        Object.assign(this, { spCD, swCD, globalCD });
        this.charStop = this.charStop - 1 * dt;
    } else {
        if (this.imune <= 0) { this.frame += 8 * dt; }
        if (this.atingido > 0) { this.atingido = this.atingido - 1 * combatDt; }
        this.vx = 0;
        this.vy = 0;
        this.x = this.x + this.vx * dt;
        this.y = this.y + this.vy * dt;
        this.mc = Math.floor(this.x / this.scene.map.SIZE);
        this.ml = Math.floor(this.y / this.scene.map.SIZE);
        if (this.charStop > 0) {
            this.charStop = this.charStop - 1 * dt;
        }
    }

}

Sprite.prototype.moverCircular = function (dt) {
    this.a = this.a + this.va * dt;

    this.vx = this.vm * Math.cos(this.a);
    this.vy = this.vm * Math.sin(this.a);

    if (CollisionSystem.projectile(this)) CollisionSystem.moveProjectile(this, dt);
    else CollisionSystem.move(this, dt);

    this.spCD = this.spCD - dt;
    this.swCD = this.swCD - dt;
    this.globalCD = this.globalCD - dt;
}

Sprite.prototype.moverOrtogonal = function (dt) {
    this.a = this.a + this.va * dt;
    this.frame += 8 * dt;


    this.mc = Math.floor((this.x) / this.scene.map.SIZE);
    this.ml = Math.floor((this.y) / this.scene.map.SIZE);

    this.aplicaRestricoes(dt);
    this.spCD = this.spCD - dt;
    this.swCD = this.swCD - dt;
    this.globalCD = this.globalCD - dt;
}
Sprite.prototype.aplicaRestricoes = function (dt) {
    CollisionSystem.move(this, dt);
};

Sprite.prototype.colidiuCom = function (alvo) {
    return CollisionSystem.intersects(this, alvo);
};
