/* Blue Moon — HUD do Modo Aventura. XP e nível da run; prévias visuais independentes. */
(function (root, factory) {
    const commonJS = typeof module === 'object' && module.exports;
    const api = factory(commonJS ? require('../model/AdventureMana') : root.BMAdventureMana,
        commonJS ? () => require('../model/AdventureAttributePreview') : () => root.BMAdventureAttributePreview,
        commonJS ? require('./AdventureStatusHUD') : root.BMAdventureStatusHUD,
        commonJS ? require('./UIHUDRenderer') : root.BMUIHUDRenderer,
        commonJS ? () => require('../model/AdventureProgression') : () => root.BMAdventureProgression,
        commonJS ? () => require('../model/AdventureUltimate') : () => root.BMAdventureUltimate,
        commonJS ? require('../model/AdventureViewport') : root.BMAdventureViewport);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.BMAdventureHUD = api;
})(globalThis, function (BMAdventureMana, getAttributes, statusHUD, skin, getProgression, getUltimate, V) {
    'use strict';
    const PORTRAIT = 'lyraAdventurePortrait';
    const layout = Object.freeze({ margin: 20, portraitW: 76, portraitH: 79, barX: 107, barW: 224,
        lifeY: 38, lifeH: 22, manaY: 64, manaH: 17, xpH: 8, xpY: 85,
        ultimateX: 20, ultimateY: 19, ultimateW: 26, ultimateH: 79 });
    // Dados de demonstração, separados do jogador e do inventário reais.
    const profiles = Object.freeze({
        base: Object.freeze({ level: 1, hp: 85, xp: 35, nextXp: 100, gold: 0, ultimate: false, acquired: false, energy: 0, demoItem: 0 }),
        locked: Object.freeze({ level: 1, hp: 85, xp: 35, nextXp: 100, gold: 125, ultimate: true, acquired: false, energy: 70, demoItem: 3 }),
        charged: Object.freeze({ level: 1, hp: 85, xp: 35, nextXp: 100, gold: 125, ultimate: true, acquired: false, energy: 100, demoItem: 3 }),
        active: Object.freeze({ level: 5, hp: 85, xp: 35, nextXp: 100, gold: 125, ultimate: true, acquired: true, energy: 70, demoItem: 3 }),
        ready: Object.freeze({ level: 5, hp: 85, xp: 35, nextXp: 100, gold: 125, ultimate: true, acquired: true, energy: 100, demoItem: 3 }),
        items: Object.freeze({ level: 1, hp: 85, xp: 35, nextXp: 100, gold: 125, ultimate: false, acquired: false, energy: 0, demoItem: 3 })
    });
    const overrides = new WeakMap();
    const requested = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('bmAdventureHUD') : null;
    const defaultProfile = Object.hasOwn(profiles, requested) ? requested : 'base';
    function active(scene) {
        return scene?._bmMode === 'adventure' && !!scene._bmAdventure && scene.stageIndex === scene._bmAdventure.stageIndex;
    }
    function setPreview(scene, name) {
        if (!active(scene) || !Object.hasOwn(profiles, name)) return false;
        overrides.set(scene._bmAdventure, name);
        return true;
    }
    function snapshot(scene) {
        const preview = overrides.get(scene?._bmAdventure) || (Object.hasOwn(profiles, requested) ? requested : null);
        const profile = profiles[preview || defaultProfile];
        if (!active(scene)) return profile;
        // A capacidade inclui os pontos investidos e os equipamentos atuais.
        // Resolver o módulo no momento da leitura: a ordem dos scripts pode variar.
        const maxHp = getAttributes().value(scene, 'hp');
        const health=getAttributes().syncHealth?.(scene);
        // Mesmo nas prévias visuais de Ultimate, XP e nível reais não são substituídos.
        const progress = getProgression()?.snapshot(scene);
        const u = getUltimate()?.snapshot(scene);
        const real = !preview && u ? {ultimate:u.unlocked, acquired:!!u.acquired, energy:u.energy, realUltimate:true, ultimateReady:u.ready, ultimateActive:u.active, ultimateRemaining:u.remaining, ultimateDuration:u.definition?.duration||0} : {};
        const money = !preview && globalThis.BMAdventureMoney ? {gold: globalThis.BMAdventureMoney.balance(scene)} : {};
        return { ...profile, ...(progress || {}), ...real, ...money, maxHp, hp: health?health.current:Math.min(profile.hp, maxHp) };
    }
    const manaOf = scene => ({ ...BMAdventureMana.snapshot(scene), overload: globalThis.BMAdventureCombat?.overload(scene) });
    const clamp = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
    function text(c, value, x, y, size, color, align = 'left', bold = false) {
        c.font = `${bold ? 'bold ' : ''}${size}px Arial`;
        c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
        c.fillText(String(value), x, y);
    }
    function panel(c, x, y, w, h, bg = '#211d29', edge = '#9e8969') {
        c.fillStyle = bg; c.fillRect(x, y, w, h);
        c.strokeStyle = edge; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    }
    function bar(c, assets, l, y, h, fraction, bg, fg, edge, label, textureId, glow = 0, alert = 0, mark = null) {
        const x = l.barX, w = l.barW;
        c.save();
        try {
            if (glow > 0) { c.shadowColor = '#bd9af5'; c.shadowBlur = glow; }
            panel(c, x, y, w, h, bg, edge);
            c.shadowBlur = 0;
            const fill = Math.round((w - 4) * clamp(fraction));
            if (fill > 0) {
                c.fillStyle = fg; c.fillRect(x + 2, y + 2, fill, h - 4);
                if (!skin.texture(c, assets, textureId, {x:x+2,y:y+2,w:w-4,h:h-4}, fill)) {
                    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 2, y + 2, fill, Math.min(3, h - 4));
                }
            }
            // Refusal (no mana): a red pulse under the number, which stays readable.
            if (alert > 0) { c.fillStyle = `rgba(216,44,44,${(alert * .7).toFixed(3)})`; c.fillRect(x + 1, y + 1, w - 2, h - 2); c.strokeStyle = `rgba(255,120,104,${alert.toFixed(3)})`; c.strokeRect(x + .5, y + .5, w - 1, h - 1); }
            // Sobrecarga arcana: a notch where it begins and, while a cast would have it, a pale edge.
            if (mark) {
                const at = x + 2 + Math.round((w - 4) * mark.threshold / 100);
                c.fillStyle = mark.active ? '#f4fbff' : '#8fa6bd'; c.fillRect(at - 1, y + 1, 2, h - 2);
                if (mark.active) { c.strokeStyle = '#e6f6ff'; c.lineWidth = 2; c.strokeRect(x, y, w, h); }
            }
            if (label) text(c, label, x + w / 2, y + h / 2, h >= 20 ? 12 : 10, '#fff', 'center', h >= 20);
        } finally { c.restore(); }
    }
    // Charge meter aligned vertically with the portrait, on its left.
    function ultimate(c, scene, state) {
        const {ultimateX:x,ultimateY:y,ultimateW:w,ultimateH:h}=layout;
        const ready=state.realUltimate?state.ultimateReady:state.acquired&&state.energy>=100;
        c.save();try {
            if(ready){c.shadowColor='#bd9af5';c.shadowBlur=4+3*(1+Math.sin((scene.globalCounter||0)*.08));}
            panel(c,x,y,w,h,'#30263e',ready?'#ead6ff':'#85739e');c.shadowBlur=0;
            const fill=Math.round((h-4)*clamp(state.ultimateActive?state.ultimateRemaining/state.ultimateDuration:state.energy/100));
            if(fill>0){c.fillStyle=state.acquired?'#a17ad9':'#75658e';c.fillRect(x+2,y+h-2-fill,w-4,fill);}
            if(fill>0 && state.acquired)skin.texture(c,scene.assets,'flat-purple',{x:x+2,y:y+2,w:w-4,h:h-4},fill,true);
            skin.frame(c,scene.assets,{x,y,w,h},'ultimate',{borderSize:6,frameOpacity:state.acquired?1:.55});
            if(!state.ultimateActive)text(c,`${state.energy}%`,x,y+h+12,11,ready?'#ead6ff':'#bca1d9','left',true);
            if(!state.realUltimate&&!state.acquired)text(c,'Bloqueada',x,y+h+25,10,'#9c8fae');
        }finally{c.restore();}
    }
    function drawable(image) {
        return image && image.complete !== false && (image.naturalWidth || image.width || 0) > 0 && (image.naturalHeight || image.height || 0) > 0;
    }
    function portrait(c, assets, l) {
        const { margin: x, portraitW: w, portraitH: h } = l, y = 19;
        panel(c, x, y, w, h, '#201d29');
        const img = assets.img(PORTRAIT);
        if (!drawable(img)) { skin.frame(c,assets,{x,y,w,h},'portrait'); return; }
        const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
        const scale = Math.min((w - 4) / iw, (h - 4) / ih);
        const dw = iw * scale, dh = ih * scale;
        c.imageSmoothingEnabled = true;
        c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        skin.frame(c,assets,{x,y,w,h},'portrait');
    }
    // Portrait, name, level, HP, Mana and XP. The HUD of the Astral Refuge uses it too.
    function vitals(c, assets, l, state, mana) {
        portrait(c, assets, l);
        text(c, 'LYRA', l.barX, 26, 15, '#e4ddce', 'left', true);
        text(c, 'Nv. ' + state.level, l.barX + l.barW, 26, 14, '#d5bd80', 'right');
        bar(c, assets, l, l.lifeY, l.lifeH, state.hp / state.maxHp, '#38232b', '#ae3949', '#9e796c', `${state.hp} / ${state.maxHp}`, 'stripe-red');
        bar(c, assets, l, l.manaY, l.manaH, mana.current / mana.max, '#1b2d47', '#427ec9', '#476b9a', `${mana.current} / ${mana.max}`, 'stripe-blue', 0, globalThis.BMAdventureMagic?.refusal() ?? 0, mana.overload);
        bar(c, assets, l, l.xpY, l.xpH, state.xp / state.nextXp, '#25332e', '#79ac95', '#6d806d', null, 'flat-leaf');
        text(c, `XP ${state.xp} / ${state.nextXp}`, l.barX, l.xpY + 17, 11, '#a1bfae');
    }
    // Amount and coin, centred in box. The HUD of the Astral Refuge uses it too.
    function purse(c, assets, box, gold) {
        const label=String(gold),y=31,r=9,gap=6;
        c.font='bold 15px Arial';
        const width=Math.min(box.w-42,c.measureText?.(label)?.width??label.length*9);
        const left=box.x+(box.w-width-gap-r*2)/2,x=left+width+gap+r;
        const coin=assets.img('coin');
        if(drawable(coin)){
            // Static first frame of the gold sheet, at native size.
            c.save();c.imageSmoothingEnabled=false;c.drawImage(coin,0,0,16,16,Math.round(x-8),y-8,16,16);c.restore();
        }
        c.textAlign='right';c.textBaseline='middle';c.fillStyle='#dfc080';
        c.fillText(label,left+width,y,box.w-42);
    }
    function resources(c, scene, gold) {
        const box=V.resourcePanel(scene);
        if (box.h<44) return;
        panel(c,box.x,box.y,box.w,box.h,'#211d29','#65566b');
        purse(c,scene.assets,box,gold);
        c.fillStyle='#65566b';c.fillRect(box.x+14,49,box.w-28,1);
    }
    function consumable(c, scene, state) {
        const l = V.consumableLayout(scene), k=l.scale;
        if (k<=0) return;
        if (scene.inventory?.consumables?.selected && scene.inventoryHUD) {
            scene.inventoryHUD.draw(scene);
            return;
        }
        skin.slot(c,scene.assets,{x:l.x,y:l.y,w:l.w,h:l.h});
        // Visual previews only; never change the actual inventory.
        if (state.demoItem > 0) {
            const img = scene.assets.img('heart');
            if (drawable(img)) c.drawImage(img, l.cx-20*k, l.cy-16*k, 40*k, 34*k);
            text(c, '×' + state.demoItem, l.cx+24*k, l.cy+22*k, Math.round(13*k), '#fff', 'right', true);
        } else {
            text(c, '—', l.cx, l.cy, Math.round(20*k), '#766d7c', 'center');
        }
    }
    function draw(scene) {
        if (!active(scene)) return false;
        const c = scene.ctx, state = snapshot(scene), l = V.hudLayout(layout,state.ultimate);
        V.chrome(scene);
        c.save();
        try {
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
            c.shadowBlur = 0; c.imageSmoothingEnabled = true;
            vitals(c, scene.assets, l, state, manaOf(scene));
            if (state.ultimate) ultimate(c, scene, state);
            statusHUD?.drawPlayer(c,scene,l.barX,layout.xpY+25);
            resources(c, scene, state.gold);
            consumable(c, scene, state);
            if (scene.pc?.atravessa === 1 && scene.pc.vidas > 0) {
                const b=V.resourcePanel(scene);
                if(b.h>=76){panel(c,b.x+8,b.y+b.h-15,b.w-16,14,'#20232a','#796c52');
                    text(c,'NOCLIP ATIVO',b.x+b.w/2,b.y+b.h-8,10,'#f2cd81','center',true);}
            }
        } finally { c.restore(); }
        return true;
    }
    return Object.freeze({ draw, vitals, purse, snapshot, manaOf, setPreview, layout, profiles, PORTRAIT });
});
