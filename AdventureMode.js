'use strict';

(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.BMAdventureMode = factory({
        createMap: (model) => new Grid(model),
        createPlayer: () => new Sprite({
            x: 288,
            y: 192,
            w: 12,
            h: 12,
            imgX: 0,
            imgY: 0,
            vidas: 7,
            maxVidas: 7,
            imagem: 'hero',
            comportar: porTeclasDirecionais(teclas),
            props: { tipo: 'pc' }
        }),
        createInventory: () => new Inventory(),
        createInventoryHUD: (inventory) => new InventoryHUD(inventory),
        installPlayer: (player, manager) => {
            pc = player;
            gerenciador = manager;
            manager.pc = player;
        }
    });
})(globalThis, function(dependencies) {
    const STAGE_INDEX = 4;
    const COLUMNS = 18;
    const LINES = 12;
    const TILE_SIZE = 32;
    const WIDTH = COLUMNS * TILE_SIZE;
    const HEIGHT = LINES * TILE_SIZE;
    const START = Object.freeze({ x: WIDTH / 2, y: HEIGHT / 2 });
    const viewports = new WeakMap();

    function createRoomMap(assets) {
        const matrix = Array.from({ length: LINES }, (_, y) =>
            Array.from({ length: COLUMNS }, (_, x) =>
                x === 0 || y === 0 || x === COLUMNS - 1 || y === LINES - 1 ? 6 : 0
            )
        );
        return dependencies.createMap({ COLUMNS, LINES, assets, m: matrix });
    }

    function resetScene(scene, stage, player) {
        scene.limparCena();
        scene.toRemove = [];
        scene.extras = [];
        scene.paintCorridor = [];
        scene.sceneMessages = [];
        scene.dialogo = '';
        scene.caution = false;
        scene.theEnd = 0;
        scene.cameraX = 0;
        scene.cameraY = 0;
        scene.inventory = dependencies.createInventory();
        scene.inventoryHUD = dependencies.createInventoryHUD(scene.inventory);
        scene.stageIndex = stage.index;
        scene.estagio = stage.stage;
        scene.map = stage.stage.mapa;
        scene.pc = null;
        scene.adicionar(player);
        return player;
    }

    function applyViewport(scene) {
        if (!viewports.has(scene)) {
            const canvas = scene.ctx?.canvas;
            viewports.set(scene, {
                width: scene.w,
                height: scene.h,
                canvasWidth: canvas?.width ?? scene.w,
                canvasHeight: canvas?.height ?? scene.h
            });
        }
        scene.w = WIDTH;
        scene.h = HEIGHT;
        if (scene.ctx?.canvas) {
            scene.ctx.canvas.width = WIDTH;
            scene.ctx.canvas.height = HEIGHT;
        }
    }

    function restoreViewport(scene) {
        const viewport = viewports.get(scene);
        if (!viewport) return;
        scene.w = viewport.width;
        scene.h = viewport.height;
        if (scene.ctx?.canvas) {
            scene.ctx.canvas.width = viewport.canvasWidth;
            scene.ctx.canvas.height = viewport.canvasHeight;
        }
        viewports.delete(scene);
    }

    function installAdventure(scene) {
        const manager = scene.gamer;
        if (!manager || typeof scene.limparCena !== 'function' || typeof scene.adicionar !== 'function') {
            throw new Error('Cena incompatível com o Modo Aventura.');
        }
        const stage = {
            mapa: createRoomMap(scene.assets),
            sprites: [],
            eventos: []
        };
        manager.estagios[STAGE_INDEX] = stage;
        applyViewport(scene);
        const player = dependencies.createPlayer();
        dependencies.installPlayer(player, manager);
        resetScene(scene, { index: STAGE_INDEX, stage }, player);
        player.mana = 5;
        scene._bmMode = 'adventure';
        delete scene._bmRun;
        scene._bmAdventure = {
            stageIndex: STAGE_INDEX,
            width: WIDTH,
            height: HEIGHT,
            start: { ...START },
            roomId: 'experimental-room'
        };
        scene.paused = false;
        return status(scene);
    }

    function installSelection(scene) {
        const manager = scene.gamer;
        const stage = manager?.estagios?.[1];
        if (!stage) throw new Error('Seleção de fases indisponível para o Modo Aventura.');
        restoreViewport(scene);
        const player = dependencies.createPlayer();
        player.x = 206;
        player.y = 176;
        dependencies.installPlayer(player, manager);
        resetScene(scene, { index: 1, stage }, player);
        scene._bmMode = 'selection';
        delete scene._bmRun;
        delete scene._bmAdventure;
        scene.paused = false;
        return status(scene);
    }

    function active(scene) {
        return scene?._bmMode === 'adventure' && scene.stageIndex === STAGE_INDEX;
    }

    function status(scene) {
        return active(scene) ? {
            mode: 'adventure',
            stageIndex: STAGE_INDEX,
            columns: COLUMNS,
            lines: LINES,
            width: WIDTH,
            height: HEIGHT,
            roomId: scene._bmAdventure?.roomId,
            start: { x: scene.pc?.x, y: scene.pc?.y },
            enemies: scene.spritesE?.length || 0,
            objects: scene.spritesO?.length || 0,
            powers: scene.spritesPoder?.length || 0,
            spikes: scene.spritesSpike?.length || 0
        } : {
            mode: scene?._bmMode || 'traditional',
            stageIndex: scene?.stageIndex
        };
    }

    return Object.freeze({
        STAGE_INDEX,
        COLUMNS,
        LINES,
        WIDTH,
        HEIGHT,
        START,
        start: installAdventure,
        restart: installAdventure,
        returnToSelection: installSelection,
        active,
        status
    });
});
