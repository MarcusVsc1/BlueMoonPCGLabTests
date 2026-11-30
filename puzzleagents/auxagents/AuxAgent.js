class AuxAgent {
    // Only eligibility checks without side effects belong here; planning can consume RNG in gerarTagAuxiliar.
    elegivel(graph, room) { return true; }
    static isHub(room) { const t=room?.tag; return t?.tipo==='hub'||t?.subTipo==='Hub'||t?.auxiliar==='Hub'; }
    static adjacentTraversal(graph,room) { return graph.getNeighbors(room).some(r=>['MazeAgent','AbyssAgent'].includes(r?.tag?.auxiliar)); }
    get lateReplacementEligible() { return true; }
    gerarTagAuxiliar(mapGraph, room) {
        room.tag.auxiliar = this.defaultTag;
        return true;
    }
}
if(typeof module==='object'&&module.exports)module.exports=AuxAgent;
