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
    const MAP_WIDTH = COLUMNS * TILE_SIZE;
    const MAP_HEIGHT = LINES * TILE_SIZE;
    const START = Object.freeze({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });

    function createRoomMap(assets) {
        const matrix = Array.from({ length: LINES }, (_, y) =>
            Array.from({ length: COLUMNS }, (_, x) =>
                x === 0 || y === 0 || x === COLUMNS - 1 || y === LINES - 1 ? 6 : 0
            )
        );
        return dependencies.createMap({ COLUMNS, LINES, assets, m: matrix });
    }

    // Planning lifecycle may publish through the phase authority; never owns live maps.
    function planningHook(method,...args) {
        try {
            const result=globalThis.BMAdventurePlanningLifecycle?.[method](...args);
            if(method==='start'&&result!==true) BMAdventurePhases.planningFallback(args[0],'planning-not-started');
        }
        catch (error) {
            console.warn('Adventure planning lifecycle:',error);
            if(method==='start') BMAdventurePhases.planningFallback(args[0],String(error.message||error));
        }
    }
    function resetScene(scene, stage, player) {
        globalThis.BMAdventureAionRuntime?.end(scene);
        planningHook('stop',scene,'scene-reset');
        globalThis.BMAdventureRewardRuntime?.finish(scene,stage.index===STAGE_INDEX?'restart':'abandoned');
        globalThis.BMAdventureCombatTelemetry?.finish(scene,stage.index===STAGE_INDEX?'restart':'selection');
        BMAdventureUltimateRuntime.endPhase(scene);
        globalThis.BMAdventureBossRuntime?.reset(scene);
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

    function updateCamera(scene) {
        if (!active(scene)) return false;
        return BMAdventurePhases.camera(scene);
    }

    // One textual seed per partida; restart reuses it even if the URL changes.
    function resolveSeed() {
        const requested = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('seed') : null;
        return requested ?? String(Math.floor(Math.random()*4294967296));
    }
    function installAdventure(scene, seed) {
        const manager = scene.gamer;
        if (!manager || typeof scene.limparCena !== 'function' || typeof scene.adicionar !== 'function') {
            throw new Error('Cena incompatível com o Modo Aventura.');
        }
        const preparationFlow=globalThis.BMAdventurePreparation?.enabled(typeof location!=='undefined'?location.search:'')===true;
        const preparation=preparationFlow?BMAdventurePreparation.descriptor(0):null;
        const stage = {
            mapa: preparation?dependencies.createMap({COLUMNS:preparation.columns,LINES:preparation.lines,assets:scene.assets,m:BMAdventurePhases.matrix(preparation)}):createRoomMap(scene.assets),
            sprites: [],
            eventos: []
        };
        manager.estagios[STAGE_INDEX] = stage;
        const player = dependencies.createPlayer();
        // Before the first frame: on the axis of the gate and looking at it.
        if (preparation) Object.assign(player, { ...preparation.start, direcao: BMAdventurePreparation.layout.facing });
        dependencies.installPlayer(player, manager);
        resetScene(scene, { index: STAGE_INDEX, stage }, player);
        BMAdventureMana.initialize(player);
        scene._bmMode = 'adventure';
        delete scene._bmRun;
        scene._bmAdventure = {
            seed: String(seed),
            stageIndex: STAGE_INDEX,
            width: preparation?preparation.columns*TILE_SIZE:MAP_WIDTH,
            height: preparation?preparation.lines*TILE_SIZE:MAP_HEIGHT,
            start: { ...(preparation?.start??START) },
            phaseIndex: 0,
            money: 0,
            mapIndex: preparationFlow?BMAdventurePreparation.INDEX:0,
            preparationFlow,
            roomId: preparation?.id??'experimental-room'
        };
        globalThis.BMAdventureShortcuts?.begin(scene._bmAdventure);
        globalThis.BMAdventureAionRuntime?.begin(scene); // BM_AION_V1
        BMAdventureSkills.initialize(scene);
        BMAdventureMana.syncCapacity(scene);
        player.mana = player.maxMana;
        // Initialize progression in preparation, but never spawn hostiles there.
        if (BMAdventureCombat.initialize(scene) && !preparationFlow && !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('bmAdventureRoom') === 'empty')) {
            BMAdventureCombat.spawnExperimentalEnemies(scene);
        }
        globalThis.BMAdventureConsumableScenario?.mount(scene, globalThis.location?.search ?? '');
        globalThis.BMAdventureShortcuts?.ready(scene);
        updateCamera(scene);
        scene.paused = false;
        globalThis.BMAdventureMusic?.prepare(scene);
        planningHook('start',scene);
        return status(scene);
    }

    function installSelection(scene) {
        const manager = scene.gamer;
        const stage = manager?.estagios?.[1];
        if (!stage) throw new Error('Seleção de fases indisponível para o Modo Aventura.');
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
            columns: scene.map.COLUMNS,
            lines: scene.map.LINES,
            width: scene.map.COLUMNS * TILE_SIZE,
            height: scene.map.LINES * TILE_SIZE,
            roomId: scene._bmAdventure?.roomId,
            phase: BMAdventurePhases.status(scene),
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
        MAP_WIDTH,
        MAP_HEIGHT,
        START,
        start: scene => installAdventure(scene, resolveSeed()),
        restart: scene => installAdventure(scene, active(scene) && scene._bmAdventure?.seed != null ? scene._bmAdventure.seed : resolveSeed()),
        returnToSelection: installSelection,
        updateCamera,
        stepPhase: scene => {
            const started=BMAdventurePhases.advance(scene, dependencies.createMap);
            planningHook('afterStep',scene,started);
            return started;
        },
        drawPhase: scene => BMAdventurePhases.draw(scene),
        transitionActive: scene => BMAdventurePhases.transitioning(scene),
        tickTransition: (scene,dt) => BMAdventurePhases.tickTransition(scene,dt),
        phaseStatus: scene => BMAdventurePhases.status(scene),
        spawnEnemy: (scene, ...args) => {
            globalThis.BMAdventureAionRuntime?.disqualify(scene,'ferramenta: spawnEnemy');
            return BMAdventurePhases.spawnEnemy(scene, ...args);
        },
        active,
        status
    });
});
