/* Cenário dirigido na antessala inicial; não participa da geração ou dos drops. */
globalThis.BMAdventureConsumableScenario = (() => {
    function mount(scene, search) {
        const variant = new URLSearchParams(search).get('bmAdventureConsumables');
        if (!['demo', 'limit', 'keys'].includes(variant) || !scene._bmAdventure.preparationFlow) return;
        const items = BMAdventureConsumables;
        // Duas chaves que sobram e uma poção de cada: o que fica e o que sai ao concluir a fase.
        if (variant === 'keys') {
            for (const item of [scene.gamer.criarChave(0, 0, 0), items.createPickup('hp-potion', 0, 0), scene.gamer.criarChave(0, 0, 4), items.createPickup('mana-potion', 0, 0)]) scene.inventory.add(item);
            scene.inventoryHUD.inventoryChanged();
            return;
        }
        if (variant === 'limit') {
            for (let i = 1; i < items.stackLimit; i++) {
                scene.inventory.add(items.createPickup('hp-potion', 0, 0));
            }
        }
        scene.pc.vidas = scene.pc.maxVidas * .2;
        scene.pc.mana = scene.pc.maxMana * .2;
        for (const [id, row] of [['hp-potion', 9], ['mana-potion', 7]]) {
            for (const column of [7, 8, 9]) {
                const item=items.createPickup(id, column, row);
                globalThis.BMAdventureRewardRuntime?.runtimePickup(scene,item,`consumable-demo:${column},${row}`,'consumable',id);
                scene.estagio.sprites.push(item);
            }
        }
        scene.incluirInimigos();
    }
    return Object.freeze({mount});
})();
