/* Resource reservation and placement for abyss rooms. No combat dependency. */
const AbyssResourcePlanner = (()=>{
    const manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
    // Relocate the original Hub 3/4 resources only to an adjacent normal Hub.
    // Reserve interior tiles away from its own central column and entrances.
    function reserveResources(graph,room,level,rooms,map){
        if(level<=2)return {items:[]};
        const types=level===3?['heart']:['heart','manaHeart'];
        for(const n of graph.getNeighbors(room)){
            const edge=graph.getCorridorsFromRoom(room).find(e=>e.fromRoom===n.roomId||e.toRoom===n.roomId);
            if(!edge||edge.restricoes?.length)continue;
            if(!rooms.includes(n)||n.tag?.tipo!=='hub'||n.tag?.subTipo!=='Hub'||n.tag?.auxiliar!=='Hub'||n.tag?.collectible||n.restricoes?.length||n.bmAbyssResourceReserved)continue;
            const b=n.cells?.[0],w=n.roomWidth,h=n.roomHeight;if(!b||w<5||h<5)continue;
            const cells=n.cells.filter(p=>p.x>b.x&&p.x<b.x+w-1&&p.y>b.y&&p.y<b.y+h-1&&Math.abs(p.x-(b.x+(w-1)/2))>=1.5&&
                map.cells[p.x]?.[p.y]?.tipo===0&&!map.cells[p.x][p.y].bmAbyssTerrain&&n.terminalCells.every(t=>manhattan(p,t)>=2));
            const chosen=[];for(const p of cells){if(chosen.every(q=>manhattan(p,q)>=2))chosen.push(p);if(chosen.length===types.length)break;}
            if(chosen.length===types.length)return {recipient:n,items:chosen.map((p,i)=>({x:p.x,y:p.y,type:types[i]}))};
        }
        return null;
    }
    function placeResources(room,manager,scene){
        for(const p of room.bmAbyssMovedResources||[])scene.adicionar(manager.criarPoder(p.type,p.x,p.y));
        if(room.bmAbyssMovedResources)room.bmAbyss.relocatedResources=room.bmAbyssMovedResources.map(p=>({...p}));
        delete room.bmAbyssMovedResources;
    }
    return Object.freeze({reserveResources,placeResources});
})();
if(typeof module==='object'&&module.exports)module.exports=AbyssResourcePlanner;
