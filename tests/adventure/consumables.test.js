'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createLoader} = require('../core/game-loader');

function scenario(limit) {
    const s = cena1, mode = BMAdventureMode, phase = BMAdventurePhases;
    const hp = 'hp-potion', mana = 'mana-potion';
    const checks = [];
    const check = (condition, label) => { assert.ok(condition, label); checks.push(label); };
    const list = () => s.inventory.consumables;
    const stock = id => [...list().nodes()].find(n => n.item.props.consumableId === id)?.quantity ?? 0;
    const selected = () => list().selected?.item.props.consumableId;
    const pickup = (id, n = 0) => s.spritesPoder.filter(item => item.props.consumableId === id)[n];
    function position(target) {
        Object.assign(s.pc, {x: target.x, y: target.y});
        CollisionSystem.sync(s.pc, s.map);
    }
    function collect(item) {
        position(item);
        s.checaColisao();
        s.removeSprites();
    }
    mode.start(s);
    check(s.pc.vidas < s.pc.maxVidas && s.pc.mana < s.pc.maxMana, 'recursos reduzidos na antessala');

    if (limit) {
        check(stock(hp) === 98 && stock(mana) === 0, 'fixture inicia com 98 HP e 0 Mana');
        collect(pickup(hp));
        const excess = pickup(hp);
        collect(excess);
        check(stock(hp) === 99 && !s.inventory.hidden(excess) && s.spritesPoder.includes(excess),
            'coletável excedente permanece em cena');
        check(BMAdventureConsumables.useSelected(s) && stock(hp) === 98, 'liberar espaço consome uma unidade');
        collect(excess);
        check(stock(hp) === 99 && s.inventory.hidden(excess) && !s.spritesPoder.includes(excess),
            'excedente coletável após liberar espaço');
        return checks;
    }

    const owned = s.inventory;
    const first = pickup(hp);
    collect(first);
    collect(pickup(hp));
    collect(pickup(hp));
    collect(pickup(mana));
    check(stock(hp) === 3 && stock(mana) === 1 && list().size === 2, 'pilhas independentes por tipo');
    s.spriteCounter = 0;
    s.spritesPoder = [];
    s.incluirInimigos();
    check(!s.spritesPoder.includes(first) && s.spritesPoder.length === 2, 'remontagem filtra coletados');
    check(BMAdventureAttributePreview.allocate(s, 'hp'), 'atributo efetivo acima da base');
    check(BMAdventureSkills.acquire(s, 'arcane-reserve'), 'habilidade altera capacidade de Mana');
    const maxHp = BMAdventureAttributePreview.value(s, 'hp'), maxMana = BMAdventureMana.snapshot(s).max;
    assert.ok(maxMana > BMAdventureMana.MAX);
    const pad = {index: 0, id: 'Test Standard Controller', mapping: 'standard',
        connected: true, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed:false,value:0}))};
    navigator.getGamepads = () => [pad];
    function tick(n = 1) {
        for (let i = 0; i < n; i++) {
            BMGameOver.tick(s, 1/60);
            input.update();
            bmUpdateGamepadActions(s, input, 1/60);
        }
    }
    function button(i, held) { pad.buttons[i] = {pressed: held, value: Number(held)}; }
    function press(i, frames = 1) { button(i, true); tick(frames); button(i, false); tick(); }
    function toggle() { press(0); press(13); press(0); }
    function go(target) {
        const ports = mode.phaseStatus(s).portals;
        const m = phase.matrix(phase.current(s));
        const row = m.findIndex((cells,y) => cells.some((t,x) => t === 0 &&
            ports.every(p => Math.hypot(p.x-(x+.5)*32,p.y-(y+.5)*32)>32)));
        const col = m[row].findIndex((t,x) => t === 0 &&
            ports.every(p => Math.hypot(p.x-(x+.5)*32,p.y-(row+.5)*32)>32));
        position({x:(col+.5)*32,y:(row+.5)*32});
        mode.stepPhase(s);
        BMTestOpenGate(s);
        const portal = mode.phaseStatus(s).portals.find(p => p.target === target);
        assert.ok(portal?.open, `portal ${target}: ${JSON.stringify(portal)}`);
        position(portal);
        assert.ok(mode.stepPhase(s), 'portal inicia transição');
        for (let i=0; i<100 && mode.transitionActive(s); i++) mode.tickTransition(s, 1/60);
        assert.ok(!mode.transitionActive(s), 'fade termina');
    }

    s.pc.vidas = maxHp * .2;
    const startingHp = s.pc.vidas;
    press(6, 6);
    check(s.pc.vidas-startingHp === Math.ceil(.3*maxHp) && stock(hp) === 2, 'L2 mantido consome uma unidade e cura 30% efetivos, para cima');
    check(BMAdventureDamageNumbers.snapshot(s).some(n => n.kind === 'heal'), 'feedback visual nativo de HP');
    const oldMana = s.pc.mana;
    press(5);
    check(selected() === mana, 'R1 navega até Mana');
    press(6);
    check(s.pc.mana-oldMana === Math.ceil(.3*maxMana) && stock(mana) === 0 && selected() === hp,
        'Mana cura 30% e remove pilha esgotada da roleta');
    check(BMAdventureDamageNumbers.snapshot(s).some(n => n.kind === 'mana'), 'feedback visual nativo de Mana');
    collect(pickup(mana));
    s.pc.vidas = maxHp;
    press(6);
    check(stock(hp) === 2, 'HP cheio não gasta poção');
    const hpNode = list().selected;
    s.pc.vidas = 0;
    check(!BMAdventureConsumables.use(s,hpNode) && stock(hp) === 2, 'sem ressurreição');
    s.pc.vidas = startingHp;

    go(0);
    check(s.inventory === owned && stock(hp) === 2 && stock(mana) === 1 &&
        !s.spritesPoder.some(item => item.props.consumableId), 'persiste da antessala para dungeon sem duplicar');
    const enemies = () => [...new Set([...s.spritesE,...s.estagio.sprites])].filter(BMAdventureMapContracts.hostile);
    const enemy = enemies()[0];
    check(enemy?.vidas > 0, 'encontro de combate real');
    press(9); press(13); press(0); press(4);
    const effects = () => JSON.stringify([s.globalCounter, enemy.x, enemy.y, s.pc.x, s.pc.y,
        s.spritesT.length, s.spritesTE.length]);
    const frozen = effects();
    const sounds = [];
    const play = s.assets.play;
    s.assets.play = key => sounds.push(key);
    const texts = [], centered = [];
    ctx.fillText = (text,x) => {
        texts.push(String(text));
        if(ctx.textAlign === 'center' && x === 573) centered.push(String(text));
    };
    tick();
    check(texts.includes('Poção de HP') && texts.includes('Quantidade') && !texts.includes('Utilizar') &&
        !texts.includes('Remover da roleta'), 'aba Itens exibe detalhes antes de abrir as ações');
    texts.length = 0;
    press(0, 5);
    check(stock(hp) === 2 && effects() === frozen && centered.includes('Utilizar') &&
        centered.includes('Remover da roleta') && !texts.includes('A roleta será atualizada ao voltar ao jogo.'),
        'confirmação abre as opções centralizadas sem consumir nem exibir o aviso');
    press(1);
    texts.length = 0;
    tick();
    check(texts.includes('Poção de HP') && !texts.includes('Utilizar'), 'cancelar fecha as opções e permanece em Itens');
    toggle();
    check(!list().excluded.has(hp) && selected() === hp, 'edição é temporária');
    toggle();
    texts.length = 0;
    press(0);
    check(texts.includes('Remover da roleta'), 'adicionar de volta altera o rótulo da ação');
    press(1);
    toggle();
    press(0);
    press(5); press(4);
    texts.length = 0;
    tick();
    check(texts.includes('Poção de HP') && !texts.includes('Utilizar'), 'trocar de aba fecha as ações sem perder o rascunho');
    press(1); press(0); press(4);
    texts.length = 0;
    press(0);
    check(texts.includes('Adicionar à roleta') && !list().excluded.has(hp), 'rascunho sobrevive à aba e ao submenu');
    press(0, 5);
    check(s.pc.vidas-startingHp === Math.ceil(.3*maxHp) && stock(hp) === 1 && s.paused &&
        effects() === frozen && sounds.filter(k => k === 'heal').length === 1,
        'confirmar durante combate pausado tem efeito imediato e único, sem simulação');
    s.pc.mana = maxMana;
    press(13); press(0); press(0);
    check(stock(mana) === 1, 'Mana cheia não gasta poção pelo menu');
    s.pc.mana = maxMana-1;
    press(0);
    texts.length = 0;
    tick();
    check(s.pc.mana === maxMana && stock(mana) === 0 && texts.includes('Poção de HP'),
        'limite de Mana e seleção do anterior ao esgotar a última posição');
    press(1); button(6,true); press(9);
    check(s.paused && !list().excluded.has(hp), 'soltura obrigatória antes de efetivar');
    button(6,false); tick();
    check(!s.paused && list().excluded.has(hp) && list().selected === null && !s.inventoryHUD.layout().size &&
        stock(hp) === 1 && effects() === frozen, 'despausa efetiva a lista vazia sem repetir consumo ou atacar');
    s.assets.play = play;
    check(!list().select(1) && !BMAdventureConsumables.useSelected(s), 'roleta sem elegíveis é inerte');

    const key = s.gamer.criarChave(6,6,1);
    const door = s.gamer.criarPorta(6,6,1);
    const boots = s.gamer.criarBotaAntiLava(6,6);
    s.inventory.add(key);
    s.inventory.add(boots);
    check(list().selected.item === key && !list().select(-1) && s.inventory.hasPermanent('lavaBoots'),
        'chave é única elegível e bota permanece permanente');
    check(!BMAdventureConsumables.useSelected(s) && s.inventory.tryDoor(s,door,{}), 'consumo ignora chave e porta nativa a utiliza');
    check(!list().selected && stock(hp) === 1, 'porta não consome a poção desabilitada');
    s.pc.vidas = maxHp-1;
    const menu = BMAdventureCharacterMenu.open(s);
    menu.tab = 3;
    BMAdventureCharacterMenu.action(s,menu,'confirm');
    check(BMAdventureCharacterMenu.action(s,menu,'confirm') === 'decision' && stock(hp) === 0 && s.pc.vidas === maxHp,
        'poção excluída pode ser usada pelo menu e não ultrapassa o máximo');
    texts.length = 0;
    BMAdventureCharacterMenu.draw(s,menu);
    check(texts.includes('Nenhum consumível no inventário.') && !BMAdventureConsumables.use(s,hpNode),
        'estado vazio e nó esgotado não pode ser reutilizado');
    s.inventory.add(BMAdventureConsumables.createPickup(hp,6,6));
    s.inventory.add(BMAdventureConsumables.createPickup(mana,6,6));
    check(stock(hp) === 1 && list().excluded.has(hp) && selected() === mana, 'reaquisição preserva preferência');
    s.pc.vidas = maxHp-1;
    BMAdventureCharacterMenu.action(s,menu,'confirm');
    BMAdventureCharacterMenu.action(s,menu,'confirm');
    texts.length = 0;
    BMAdventureCharacterMenu.draw(s,menu);
    check(stock(hp) === 0 && menu.row === 0 && texts.includes('Poção de Mana') && !texts.includes('Poção de HP'),
        'remoção da primeira pilha compacta a lista e seleciona a próxima');
    s.inventory.add(BMAdventureConsumables.createPickup(hp,6,6));
    list().applyExclusions(new Set([hp,mana]));
    check(list().size === 2 && !list().selected && !s.inventoryHUD.layout().size && !list().select(1),
        'todas as pilhas podem ficar excluídas ao mesmo tempo');
    list().applyExclusions(new Set());
    if (selected() !== mana) list().select(1);
    check(list().select(1) && selected() === hp && list().select(1) && selected() === mana &&
        list().select(-1) && selected() === hp, 'navegação circular nos dois sentidos');
    list().applyExclusions(new Set([hp]));
    check(selected() === mana && !list().select(1), 'excluir seleção avança para próxima elegível');

    const graph = mode.phaseStatus(s).graph;
    const entry = s.map, next = graph.spine[1];
    const travel = target => { for (const hostile of enemies()) hostile.vidas=0; go(target); };
    travel(next);
    travel(0);
    check(s.map === entry && s.inventory === owned && stock(hp) === 1 && stock(mana) === 1 &&
        selected() === mana, 'ida e volta entre mapas mantém pilhas e preferência');
    for (const j of graph.spine.slice(1)) travel(j);
    travel(graph.count);
    BMTestCrossBoss(s); // 15J
    check(mode.phaseStatus(s).phaseIndex === 2 && mode.phaseStatus(s).preparation &&
        s.inventory === owned && stock(hp) === 1 && stock(mana) === 1 && list().excluded.has(hp),
        'avanço real à antessala da fase 2 preserva estoque');

    // O reinício e o abandono devem descartar o rascunho sem publicá-lo nem no inventário antigo.
    const openItems = () => { press(9); press(13); press(0); press(4); };
    function exit(restart) {
        press(1);
        for (let i=1; i<(restart?4:5); i++) press(13);
        press(0); press(13); press(0);
        tick(70);
    }
    openItems(); toggle(); exit(true);
    check(s.inventory !== owned && !list().size && !list().excluded.size && owned.consumables.excluded.has(hp),
        'reinício descarta rascunho e cria estoque novo');
    const restarted = s.inventory;
    collect(pickup(hp));
    openItems(); toggle(); exit(false);
    check(s.inventory !== restarted && !list().size && !restarted.consumables.excluded.size && !mode.active(s),
        'abandono descarta rascunho sem efetivá-lo');
    return checks;
}

// 15K.7.1: a quantidade recuperada é inteira na origem, em qualquer capacidade; HUD e inventário a acompanham.
function rounding() {
    const s = cena1, A = BMAdventureAttributePreview, E = BMAdventureEquipment, C = BMAdventureConsumables;
    BMAdventureMode.start(s);
    s.gameDefiner();
    const list = () => s.inventory.consumables, texts = [], hpMax = () => A.value(s,'hp'), manaMax = () => BMAdventureMana.snapshot(s).max;
    const node = id => [...list().nodes()].find(n => n.item.props.consumableId === id);
    const give = id => s.inventory.add(C.createPickup(id,0,0));
    const drink = (id, field, from, max) => {
        give(id);
        s.pc[field] = from;
        const used = C.use(s,node(id)), left = node(id)?.quantity ?? 0;
        if (left) list().consume(node(id));
        assert.equal(used, from < max);
        assert.equal(left, used ? 0 : 1);
        return s.pc[field];
    };
    const seen = {hp:{}, mana:{}};
    function check() {
        for (const [id,field,max,log] of [['hp-potion','vidas',hpMax(),seen.hp],['mana-potion','mana',manaMax(),seen.mana]]) {
            const gain = Math.ceil(max*.3);
            log[max] = gain;
            for (const from of [1,2,Math.floor(max/2),max-gain,max-gain+1,max-1,max]) assert.equal(drink(id,field,from,max),Math.min(max,from+gain));
            let value = 1;
            while (value < max) { const next = drink(id,field,value,max); assert.ok(Number.isInteger(next) && next > value); value = next; }
        }
    }
    const wear = (id, level) => assert.ok(E.replace(s,{shop:true,item:E.get(id,level)}), `${id} +${level}`);
    const shop = BMAdventureAionShop;
    globalThis.BMAdventureAionShop = {...shop,sells:() => true};
    for (let level = 1; level <= 8; level++) {
        if (level > 1) BMAdventureProgression.grant(s,BMAdventureProgression.required(level-1));
        for (const id of ['body-leather','body-apprentice','body-sorcerer','bracelet-spirit'])
            for (let up = 0; up < 4; up++) { wear(id,up); check(); }
    }
    for (const id of ['vitality','arcane-reserve']) for (let i = 0; i < 3; i++) { assert.ok(BMAdventureSkills.acquire(s,id)); check(); }
    globalThis.BMAdventureAionShop = shop;
    ctx.fillText = text => texts.push(String(text));
    s.pc.vidas = 1; give('hp-potion'); C.use(s,node('hp-potion'));
    s.pc.mana = 1; give('mana-potion'); C.use(s,node('mana-potion'));
    BMAdventureHUD.draw(s);
    assert.ok(texts.includes(`${1+Math.ceil(hpMax()*.3)} / ${hpMax()}`) && texts.includes(`${1+Math.ceil(manaMax()*.3)} / ${manaMax()}`),texts.join('|'));
    assert.ok(!texts.some(t => /\d\.\d/.test(t)));
    return seen;
}

function test(root = path.resolve(__dirname, '../..')) {
    const load = createLoader(root, {preparation:'current'});
    const query = 'bmAdventurePoints=demo&bmAdventureTheme=fortaleza&bmAdventureBudget=tactical';
    const results = Object.fromEntries(['demo','limit'].map(variant => {
        const sandbox = load(1,12,true,`${query}&bmAdventureConsumables=${variant}`);
        sandbox.assert = assert;
        const checks = vm.runInContext(`(${scenario.toString()})(${variant === 'limit'})`,sandbox,{timeout:180000});
        return [variant,{seed:1,query:`${query}&bmAdventureConsumables=${variant}`,checks}];
    }));
    const plain = load(1,12,true,query.replace('bmAdventurePoints=demo&',''));
    plain.assert = assert;
    const seen = JSON.parse(JSON.stringify(vm.runInContext(`(${rounding.toString()})()`,plain,{timeout:180000})));
    for (const values of Object.values(seen)) assert.ok(Object.keys(values).some(n => n%10) && Object.keys(values).some(n => !(n%10)));
    assert.deepEqual([105,120,125,149].map(n => Math.ceil(n*.3)),[32,36,38,45]);
    assert.deepEqual([50,63,65,71].map(n => Math.ceil(n*.3)),[15,19,20,22]);
    results.capacidades = seen;
    const keys = {up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',sword:'KeyK',fire:'KeyH',
        previous:'KeyT',next:'KeyY',map:'KeyM',resetSokoban:'KeyP',confirm:'Enter',pause:'Escape',ultimate:'KeyU'};
    const pad = {sword:0,fire:1,previous:4,next:5,map:3,resetSokoban:7,pause:9,ultimate:6};
    const g = {mapping:'standard',id:'Test rebind',buttons:Array(17).fill({})};
    const saved = {keys,pads:{'standard:Test rebind':pad}};
    const code = fs.readFileSync(path.join(root,'Controls.js'),'utf8');
    const controls = vm.runInNewContext(code+'\nBMControls;', {localStorage:{getItem:()=>JSON.stringify(saved),setItem(){}}});
    for(const [action,key] of Object.entries(keys)) assert.equal(controls.key(action),key);
    for(const [action,button] of Object.entries(pad)) assert.equal(controls.profile(g)[action],button);
    assert(!Object.values(keys).includes(controls.key('useItem')));
    assert(!Object.values(pad).includes(controls.profile(g).useItem));
    assert.equal(controls.bindKey('useItem','KeyZ'),'');
    assert.equal(controls.keyAction('KeyZ'),'useItem');
    assert.equal(controls.bindPad(g,'useItem',10),'');
    assert.equal(controls.profile(g).useItem,10);
    const raw = controls.profile({mapping:'',id:'PS3/PC Gamepad',buttons:Array(17).fill({})});
    assert.deepEqual([raw.useItem,raw.previous,raw.next,raw.confirm,raw.back,raw.map,raw.resetSokoban],
        [6,4,5,2,1,0,7]);
    const ordinary = load(1,12,true,query);
    assert.ok(vm.runInContext(`(()=>{
        BMAdventureMode.start(cena1);
        return !cena1.spritesPoder.length && !cena1.inventory.consumables.size &&
            cena1.pc.vidas===cena1.pc.maxVidas && cena1.pc.mana===cena1.pc.maxMana;
    })()`,ordinary));
    return {...results,legacyMappingAndRemap:true,ordinaryPreparationUnchanged:true};
}

if (require.main === module) console.log(JSON.stringify(test(),null,2));
module.exports = {test};
