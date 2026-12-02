/* Blue Moon — HUD exclusivo do Modo Aventura. Etapa 2: apresentação, sem progressão. */
(function (root, factory) {
    const commonJS = typeof module === 'object' && module.exports;
    const api = factory(commonJS ? require('../model/AdventureMana') : root.BMAdventureMana,
        commonJS ? () => require('../model/AdventureAttributePreview') : () => root.BMAdventureAttributePreview);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.BMAdventureHUD = api;
})(globalThis, function (BMAdventureMana, getAttributes) {
    'use strict';
    const PORTRAIT = 'lyraAdventurePortrait';
    const layout = Object.freeze({ margin: 20, portraitW: 76, portraitH: 79, barX: 107, barW: 224,
        lifeY: 38, lifeH: 22, manaY: 64, manaH: 17, ultimateY: 85, ultimateH: 13, xpH: 8, xpY: 102 });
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
        const profile = profiles[overrides.get(scene?._bmAdventure) || defaultProfile];
        if (!active(scene)) return profile;
        // A capacidade inclui os pontos investidos e os equipamentos atuais.
        // Resolver o módulo no momento da leitura: a ordem dos scripts pode variar.
        const maxHp = getAttributes().value(scene, 'hp');
        return { ...profile, maxHp, hp: Math.min(profile.hp, maxHp) };
    }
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
    function bar(c, y, h, fraction, bg, fg, edge, label, glow = 0) {
        const x = layout.barX, w = layout.barW;
        c.save();
        try {
            if (glow > 0) { c.shadowColor = '#bd9af5'; c.shadowBlur = glow; }
            panel(c, x, y, w, h, bg, edge);
            c.shadowBlur = 0;
            const fill = Math.round((w - 4) * clamp(fraction));
            if (fill > 0) {
                c.fillStyle = fg; c.fillRect(x + 2, y + 2, fill, h - 4);
                c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 2, y + 2, fill, Math.min(3, h - 4));
            }
            if (label) text(c, label, x + w / 2, y + h / 2, h >= 20 ? 12 : 10, '#fff', 'center', h >= 20);
        } finally { c.restore(); }
    }
    function drawable(image) {
        return image && image.complete !== false && (image.naturalWidth || image.width || 0) > 0 && (image.naturalHeight || image.height || 0) > 0;
    }
    function portrait(c, assets) {
        const { margin: x, portraitW: w, portraitH: h } = layout, y = 19;
        panel(c, x, y, w, h, '#201d29');
        const img = assets.img(PORTRAIT);
        if (!drawable(img)) return;
        const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
        const scale = Math.min((w - 4) / iw, (h - 4) / ih);
        const dw = iw * scale, dh = ih * scale;
        c.imageSmoothingEnabled = true;
        c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    function currency(c, scene, gold) {
        const x = scene.w - 43, y = 36;
        c.fillStyle = '#cba153'; c.strokeStyle = '#f0cf85'; c.lineWidth = 1;
        c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill(); c.stroke();
        c.strokeStyle = '#98713a'; c.beginPath(); c.arc(x, y, 6.5, 0, Math.PI * 2); c.stroke();
        text(c, gold, x - 16, y, 16, '#dfc080', 'right', true);
    }
    function consumable(c, scene, state) {
        // Mesmo centro da roleta original (56, h-66). Os dados de demonstração
        // não são inseridos no inventário real, não podem ser utilizados ou coletados.
        const x = 24, y = scene.h - 98, w = 64, h = 64;
        panel(c, x, y, w, h, '#201d29');
        if (scene.inventory?.consumables?.selected && scene.inventoryHUD) {
            scene.inventoryHUD.draw(scene);
        } else if (state.demoItem > 0) {
            const img = scene.assets.img('heart');
            if (drawable(img)) c.drawImage(img, 36, scene.h - 82, 40, 34);
            text(c, '×' + state.demoItem, 80, scene.h - 44, 13, '#fff', 'right', true);
        } else {
            text(c, '—', 56, scene.h - 66, 20, '#766d7c', 'center');
        }
    }
    function draw(scene) {
        if (!active(scene)) return false;
        const c = scene.ctx, state = snapshot(scene);
        c.save();
        try {
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
            c.shadowBlur = 0; c.imageSmoothingEnabled = true;
            portrait(c, scene.assets);
            text(c, 'LYRA', layout.barX, 26, 15, '#e4ddce', 'left', true);
            text(c, 'Nv. ' + state.level, layout.barX + layout.barW, 26, 14, '#d5bd80', 'right');
            bar(c, layout.lifeY, layout.lifeH, state.hp / state.maxHp, '#38232b', '#ae3949', '#9e796c', `${state.hp} / ${state.maxHp}`);
            const mana = BMAdventureMana.snapshot(scene);
            bar(c, layout.manaY, layout.manaH, mana.current / mana.max, '#1b2d47', '#427ec9', '#476b9a', `${mana.current} / ${mana.max}`);
            if (state.ultimate) {
                const ready = state.acquired && state.energy >= 100;
                const label = state.acquired ? `${state.energy}%` : `${state.energy}% — Bloqueada`;
                const pulse = ready ? 4 + 3 * (1 + Math.sin((scene.globalCounter || 0) * .08)) : 0;
                bar(c, layout.ultimateY, layout.ultimateH, state.energy / 100, '#30263e', state.acquired ? '#a17ad9' : '#75658e', '#85739e', label, pulse);
            }
            const xpY = state.ultimate ? layout.xpY : layout.ultimateY;
            bar(c, xpY, layout.xpH, state.xp / state.nextXp, '#25332e', '#79ac95', '#6d806d');
            text(c, `XP ${state.xp} / ${state.nextXp}`, layout.barX, xpY + 17, 11, '#a1bfae');
            currency(c, scene, state.gold);
            consumable(c, scene, state);
            if (scene.pc?.atravessa === 1 && scene.pc.vidas > 0) {
                panel(c, scene.w - 137, 54, 125, 24, '#20232a', '#796c52');
                text(c, 'NOCLIP ATIVO', scene.w - 16, 66, 12, '#f2cd81', 'right', true);
            }
        } finally { c.restore(); }
        return true;
    }
    return Object.freeze({ draw, snapshot, setPreview, layout, profiles, PORTRAIT });
});
