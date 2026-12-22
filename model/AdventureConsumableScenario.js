/* Cenário dirigido na antessala inicial; não participa da geração ou dos drops. */
globalThis.BMAdventureConsumableScenario = (() => {
    function mount(scene, search) {
        const variant = new URLSearchParams(search).get('bmAdventureConsumables');
        if (!['demo', 'limit'].includes(variant) || !scene._bmAdventure.preparationFlow) return;
        const items = BMAdventureConsumables;
        if (variant === 'limit') {
            for (let i = 1; i < items.stackLimit; i++) {
                scene.inventory.add(items.createPickup('hp-potion', 0, 0));
            }
        }
        scene.pc.vidas = scene.pc.maxVidas * .2;
        scene.pc.mana = scene.pc.maxMana * .2;
        for (const [id, row] of [['hp-potion', 4], ['mana-potion', 7]]) {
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
