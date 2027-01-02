/* What each cell of a natural map is, apart from theme, tileset and collision. The collision of the game stays the only authority:
 * tile() says which native cell type stands for a kind. A crossing is a floor of its own: what is under it (water, abyss) never
 * reaches who walks on it. `submersion` is only a picture (utils/AdventureSubmersion) and belongs to the terrain, not to a theme. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureNaturalTerrain=api;})(globalThis,function(){'use strict';
const FLOOR=0,SHALLOW=1,DEEP=2,ABYSS=3,CROSSING=4,ROCK=6;
// depth: share of the sprite under water, from the feet. alpha: opacity of that part.
const water=Object.freeze({depth:.3,alpha:.5,tint:'#2f8fb8',tintAlpha:.3,ripples:true,splashes:true});
const kind=(id,walkable,tile,submersion=null)=>Object.freeze({id,walkable,tile,submersion});
// 15 is the open gap of CollisionSystem (OPEN_GAP): it stops feet and lets magic over. Not 14, the base of free-standing pieces, which is solid for both.
const kinds=Object.freeze({[FLOOR]:kind('piso',true,0),[SHALLOW]:kind('agua-rasa',true,0,water),[DEEP]:kind('agua-profunda',false,15),[ABYSS]:kind('abismo',false,15),[CROSSING]:kind('travessia',true,0),[ROCK]:kind('rocha',false,6)});
const of=v=>kinds[v]??null,walkable=v=>kinds[v]?.walkable===true,impassable=v=>v===DEEP||v===ABYSS;
const each=(m,f)=>m.map((row,y)=>row.map((v,x)=>f(v,x,y)));
/* 0 and 6 only: what the planners of the Adventure read. tiles: native cell types. */
const matrix=m=>each(m,v=>walkable(v)?0:6),tiles=m=>each(m,v=>of(v).tile);
/* The terrain under a point of the world, in pixels. */
const at=(m,x,y,size=32)=>m[Math.floor(y/size)]?.[Math.floor(x/size)]??ROCK;
return Object.freeze({FLOOR,SHALLOW,DEEP,ABYSS,CROSSING,ROCK,kinds,of,walkable,impassable,matrix,tiles,at});});
