/* Consumíveis da Aventura: catálogo, coletável nativo e efeito sobre a partida. */
globalThis.BMAdventureConsumables = (() => {
    const stackLimit = 99;
    const definitions = new Map([
        ['hp-potion', {
            name: 'Poção de HP', description: 'Recupera 30% do HP máximo.', frame: 0,
            apply: scene => BMAdventureCombat.restoreHealth(scene, Math.ceil(BMAdventureAttributePreview.value(scene, 'hp') * .3))
        }],
        ['mana-potion', {
            name: 'Poção de Mana', description: 'Recupera 30% da Mana máxima.', frame: 1,
            apply: scene => BMAdventureCombat.recoverMana(scene, Math.ceil(BMAdventureMana.snapshot(scene).max * .3))
        }]
    ]);
    const active = scene => BMAdventureCombat.active(scene);
    const definition = item => definitions.get(item?.props?.consumableId);

    function createPickup(id, tileX, tileY) {
        const content = definitions.get(id);
        if (!content) return null;
        return new Sprite({
            x: tileX * 32 + 16, y: tileY * 32 + 16, w: 24, h: 24,
            vm: 0, imgX: content.frame, imgY: 0, spriteSize: 32,
            imagem: 'adventureConsumables', desenhar: desenharColecionavel,
            props: {tipo: 'poder', consumableId: id, stackId: 'adventure:' + id,
                stackLimit, mensagem: content.name + ' adquirida'}
        });
    }

    function use(scene, node) {
        if (!active(scene) || !(scene.pc?.vidas > 0) || scene.theEnd > 0 || !node?.quantity) return false;
        const list = scene.inventory.consumables, content = definition(node.item);
        if (!content || ![...list.nodes()].includes(node) || !(content.apply(scene) > 0)) return false;
        list.consume(node);
        scene.inventoryHUD.inventoryChanged();
        scene.assets.play('heal');
        globalThis.BMAdventureMagic?.cancel('consumível');
        return true;
    }

    function useSelected(scene) {
        if (!active(scene) || scene.paused || BMGameOver.active() ||
            BMAdventureMode.transitionActive(scene) || DungeonMapSystem.state(scene)?.open) return false;
        return use(scene, scene.inventory.consumables.selected);
    }

    return Object.freeze({active, definition, createPickup, use, useSelected, stackLimit});
})();
