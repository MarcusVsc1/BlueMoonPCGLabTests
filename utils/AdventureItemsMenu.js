/* Apresentação dos consumíveis e edição do rascunho pertencente à pausa. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(root, require('./UIMenuRenderer'));
    else root.BMAdventureItemsMenu = factory(root, root.BMUIMenuRenderer);
})(globalThis, function (root, ui) {
    const items = scene => [...(scene.inventory?.consumables.nodes() ?? [])]
        .filter(node => root.BMAdventureConsumables?.definition(node.item));

    function action(scene, menu, name) {
        if (name === 'back' && menu.itemAction !== null) {
            menu.itemAction = null;
            return 'cursor';
        }
        if (name === 'back' || name === 'start') return 'close';
        const nodes = items(scene);
        if (!nodes.length) return null;
        const node = nodes[menu.row];
        if (name === 'up' || name === 'down') {
            if (menu.itemAction !== null) {
                menu.itemAction = 1 - menu.itemAction;
                return 'cursor';
            }
            menu.row = (menu.row + (name === 'up' ? -1 : 1) + nodes.length) % nodes.length;
            return nodes.length > 1 ? 'cursor' : null;
        }
        if (name !== 'confirm') return null;
        if (menu.itemAction === null) {
            menu.itemAction = 0;
            return 'cursor';
        }
        if (menu.itemAction === 0) {
            if (!root.BMAdventureConsumables.use(scene, node)) return null;
            if (!node.quantity) menu.row = Math.max(0, Math.min(menu.row, nodes.length - 2));
        } else {
            const id = node.item.props.consumableId;
            if (menu.itemExclusions.has(id)) menu.itemExclusions.delete(id);
            else menu.itemExclusions.add(id);
        }
        menu.itemAction = null;
        return 'decision';
    }

    function draw(c, scene, menu, txt, rect, colors) {
        const nodes = items(scene);
        rect(c, 46, 130, 270, 435);
        rect(c, 335, 130, 477, 435);
        if (!nodes.length) {
            txt(c, 'Nenhum consumível no inventário.', 358, 169, 21, colors.muted);
            return;
        }
        const columns = 3, pageSize = columns * 5;
        const offset = Math.floor(menu.row / pageSize) * pageSize;
        nodes.slice(offset, offset + pageSize).forEach((node, i) => {
            const x = 56 + (i % columns) * 84, y = 144 + Math.floor(i / columns) * 82;
            const alpha = menu.itemExclusions.has(node.item.props.consumableId) ? .35 : 1;
            ui.row(c, {x, y, w: 78, h: 76}, offset + i === menu.row);
            c.imageSmoothingEnabled = false;
            scene.inventoryHUD.drawIcon(c, scene.assets, node.item, x + 39, y + 38, 62, alpha);
        });
        c.imageSmoothingEnabled = true;
        const node = nodes[menu.row], item = root.BMAdventureConsumables.definition(node.item);
        txt(c, item.name, 358, 169, 25, colors.gold, 'left', true);
        txt(c, 'Quantidade', 358, 218, 19, colors.muted);
        txt(c, node.quantity, 788, 218, 21, colors.text, 'right', true);
        rect(c, 358, 244, 430, 1, colors.edge, null);
        txt(c, item.description, 358, 271, 19);
        if (menu.itemAction === null) return;
        const toggle = menu.itemExclusions.has(node.item.props.consumableId) ? 'Adicionar à roleta' : 'Remover da roleta';
        ['Utilizar', toggle].forEach((label, index) => {
            const y = 318 + index * 54, selected = index === menu.itemAction;
            ui.row(c, {x: 358, y, w: 430, h: 46}, selected);
            txt(c, label, 573, y + 23, 19, selected ? colors.gold : colors.text, 'center');
        });
    }
    return Object.freeze({action, draw});
});
