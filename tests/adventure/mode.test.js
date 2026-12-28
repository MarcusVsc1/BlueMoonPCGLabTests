'use strict';

const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createLoader } = require('../core/game-loader');
const { createRunner } = require('../core/native-runner');

const plain = value => JSON.parse(JSON.stringify(value));
const advance = (context, ticks = 14, dt = 0.1) => {
    for (let i = 0; i < ticks; i++) vm.runInContext(`BMGameOver.tick(cena1, ${dt});`, context);
};

function mode(root) {
    const loadGame = createLoader(root);
    const adventure = loadGame(2026, 12, true, 'bmAdventureIntro=0');

    const traditionalTransition = vm.runInContext(`(()=>{
        BMGameOver.bootTitle(cena1);
        const accepted = BMGameOver.selectTitleMode(cena1, 'traditional');
        return {accepted, active: BMGameOver.titleActive()};
    })()`, adventure);
    assert.equal(traditionalTransition.accepted, true);
    assert.equal(traditionalTransition.active, true);
    advance(adventure);
    const lobby = vm.runInContext(`({
        stageIndex: cena1.stageIndex,
        mode: cena1._bmMode || 'traditional',
        titleActive: BMGameOver.titleActive(),
        traditionalStages: gerenciador.estagios.slice(0, 4).every(Boolean)
    })`, adventure);
    assert.equal(lobby.stageIndex, 1);
    assert.equal(lobby.titleActive, false);
    assert.equal(lobby.traditionalStages, true);

    vm.runInContext(`globalThis.__bmTraditionalStages = gerenciador.estagios.slice(0, 4); BMGameOver.bootTitle(cena1); BMGameOver.selectTitleMode(cena1, 'adventure');`, adventure);
    advance(adventure);
    const initial = plain(vm.runInContext(`({
        status: BMAdventureMode.status(cena1),
        mode: cena1._bmMode,
        stageIndex: cena1.stageIndex,
        stageIdentityPreserved: __bmTraditionalStages.every((stage, index) => gerenciador.estagios[index] === stage),
        player: { x: cena1.pc.x, y: cena1.pc.y, vidas: cena1.pc.vidas, mana: cena1.pc.mana },
        combatActive: BMAdventureCombat.active(cena1),
        uniqueEnemies: new Set(cena1.spritesE).size,
        acquiredSkills: BMAdventureSkills.snapshot(cena1).length,
        map: {
            columns: cena1.map.COLUMNS,
            lines: cena1.map.LINES,
            width: cena1.map.COLUMNS * cena1.map.SIZE,
            height: cena1.map.LINES * cena1.map.SIZE,
            cells: cena1.map.cells.map(column => column.map(cell => cell.tipo))
        },
        viewport: { width: cena1.w, height: cena1.h, canvasWidth: canvas.width, canvasHeight: canvas.height },
        camera: { x: cena1.cameraX, y: cena1.cameraY },
        gameplayViewport: BMAdventureViewport.area(cena1),
        rendered: {
            player: { x: cena1.pc.x - cena1.cameraX, y: cena1.pc.y - cena1.cameraY },
            room: { x: -cena1.cameraX, y: -cena1.cameraY, width: cena1.map.COLUMNS * cena1.map.SIZE, height: cena1.map.LINES * cena1.map.SIZE }
        },
        objects: {
            stage: cena1.estagio.sprites.length,
            enemies: cena1.spritesE.length,
            powers: cena1.spritesPoder.length,
            spikes: cena1.spritesSpike.length,
            interactive: cena1.spritesO.length
        }
    })`, adventure));
    assert.equal(initial.mode, 'adventure');
    assert.equal(initial.stageIndex, 4);
    assert.equal(initial.stageIdentityPreserved, true);
    assert.deepEqual(initial.player, { x: 288, y: 192, vidas: 105, mana: 50 });
    assert.equal(initial.combatActive, true);
    assert.equal(initial.uniqueEnemies, 2);
    assert.equal(initial.acquiredSkills, 0);
    assert.equal(initial.map.columns, 18);
    assert.equal(initial.map.lines, 12);
    assert.equal(initial.map.width, 576);
    assert.equal(initial.map.height, 384);
    assert.deepEqual(initial.viewport, { width: 860, height: 640, canvasWidth: 860, canvasHeight: 640 });
    assert.deepEqual(initial.gameplayViewport, {x:0,y:152,w:860,h:488});
    // 15I.2B: the two rows of outer wall drawn above the map are centred with it.
    assert.deepEqual(initial.camera, { x: -142, y: -236 });
    assert.deepEqual(initial.rendered.player, { x: 430, y: 428 });
    assert.deepEqual(initial.rendered.room, { x: 142, y: 236, width: 576, height: 384 });
    for (let x = 0; x < initial.map.columns; x++) {
        for (let y = 0; y < initial.map.lines; y++) {
            const border = x === 0 || y === 0 || x === initial.map.columns - 1 || y === initial.map.lines - 1;
            assert.equal(initial.map.cells[x][y], border ? 6 : 0, `Tile inesperado em ${x},${y}`);
        }
    }
    assert.deepEqual(initial.objects, { stage: 2, enemies: 2, powers: 0, spikes: 0, interactive: 0 });

    const collision = vm.runInContext(`(()=>{
        cena1.pc.x = 48;
        cena1.pc.y = 192;
        cena1.pc.vx = -135;
        cena1.pc.vy = 0;
        cena1.pc.mover(0.2);
        return {x:cena1.pc.x,y:cena1.pc.y};
    })()`, adventure);
    assert(collision.x >= 38 - 1e-8);
    assert(collision.x < 48);
    assert.equal(collision.y, 192);

    const sword = vm.runInContext(`(()=>{
        BMAdventureMode.restart(cena1);
        input.comandos.espada.valor = 1;
        input.comandos.fireball.valor = 0;
        cena1.pc.comportar();
        input.comandos.espada.valor = 0;
        BMAdventureMode.updateCamera(cena1);
        const shot = cena1.spritesT[0];
        return {
            models: cena1.spritesT.map(sprite => sprite.props.modelo),
            viewport: [cena1.w, cena1.h, canvas.width, canvas.height],
            screen: [shot.x - cena1.cameraX, shot.y - cena1.cameraY]
        };
    })()`, adventure);
    assert.deepEqual(plain(sword.models), ['espada']);
    assert.deepEqual(plain(sword.viewport), [860, 640, 860, 640]);
    assert.deepEqual(plain(sword.screen), [430, 428]);

    const fire = vm.runInContext(`(()=>{
        BMAdventureMode.restart(cena1);
        input.comandos.espada.valor = 0;
        input.comandos.fireball.valor = 1;
        cena1.pc.comportar();
        input.comandos.fireball.valor = 0;
        BMAdventureMode.updateCamera(cena1);
        const shot = cena1.spritesT[0];
        return {
            models:cena1.spritesT.map(sprite => sprite.props.modelo),
            mana:cena1.pc.mana,
            viewport:[cena1.w,cena1.h,canvas.width,canvas.height],
            screen:[shot.x-cena1.cameraX,shot.y-cena1.cameraY],
            expectedScreen:[
                cena1.pc.x + cena1.pc.renderOffset.x + 15 - cena1.cameraX,
                cena1.pc.y + cena1.pc.renderOffset.y + 15 - cena1.cameraY
            ]
        };
    })()`, adventure);
    assert.deepEqual(plain(fire.models), ['fireball']);
    assert.equal(fire.mana, 45);
    assert.deepEqual(plain(fire.viewport), [860, 640, 860, 640]);
    assert.deepEqual(plain(fire.screen), plain(fire.expectedScreen));

    const reset = vm.runInContext(`(()=>{
        cena1.pc.x = 100;
        BMAdventureMode.returnToSelection(cena1);
        const selection = {stageIndex:cena1.stageIndex,mode:cena1._bmMode,player:{x:cena1.pc.x,y:cena1.pc.y},viewport:{width:cena1.w,height:cena1.h,canvasWidth:canvas.width,canvasHeight:canvas.height}};
        BMGameOver.bootTitle(cena1);
        BMGameOver.selectTitleMode(cena1, 'adventure');
        return {selection};
    })()`, adventure);
    advance(adventure);
    const restarted = vm.runInContext(`({
        selection:${JSON.stringify(reset.selection)},
        status:BMAdventureMode.status(cena1),
        player:{x:cena1.pc.x,y:cena1.pc.y},
        lists:[cena1.spritesE,cena1.spritesO,cena1.spritesPoder,cena1.spritesSpike].map(a=>a.length),
        titleActive:BMGameOver.titleActive()
    })`, adventure);
    assert.equal(restarted.selection.stageIndex, 1);
    assert.equal(restarted.selection.mode, 'selection');
    assert.deepEqual(plain(restarted.selection.player), { x: 206, y: 176 });
    assert.deepEqual(plain(restarted.selection.viewport), { width: 860, height: 640, canvasWidth: 860, canvasHeight: 640 });
    assert.equal(restarted.status.mode, 'adventure');
    assert.deepEqual(plain(restarted.player), { x: 288, y: 192 });
    assert.deepEqual(plain(restarted.lists), [2, 0, 0, 0]);
    assert.equal(restarted.titleActive, false);

    const traditional = createRunner(root)(137, 12, true);
    assert.equal(traditional.actualRooms, 12);
    assert.equal(traditional.control, true);

    return {
        selection: { traditional: true, adventure: true },
        room: { width: 576, height: 384, walls: true, enemies: 2, combatDefault: true },
        player: initial.player,
        collision: plain(collision),
        actions: { sword: sword.models.length, fireball: fire.models.length },
        reset: restarted.lists,
        isolation: initial.stageIdentityPreserved,
        traditionalRegression: { rooms: traditional.actualRooms, control: traditional.control }
    };
}

if (require.main === module) {
    console.log(JSON.stringify(mode(path.resolve(__dirname, '../..')), null, 2));
}

module.exports = { mode };
