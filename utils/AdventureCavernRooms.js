/* BM_CAVERN_ART_V1 — the fixed rooms of a phase in the caverns, as the painter is told about them: the antechamber, a warm camp of miners; the way to the
 * boss, deeper and cold; the hall of each boss. The measures are those of the rooms themselves, and nothing here is a rule: what stands free in them and
 * the gate belong to the theme of the rooms (AdventureDecorationCatalog.room). null for a place without rock, as the Refuge. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../model/AdventurePreparation'):root.BMAdventurePreparation,common?require('../model/AdventureBossRooms'):root.BMAdventureBossRooms);if(common)module.exports=api;else root.BMAdventureCavernRooms=api;})(globalThis,function(Preparation,Boss){'use strict';
const Z=32,UP=2*Z,FLOOR=0,ROCK=6,LAMP={name:'lampada',color:[1,.74,.40]},GLOW={azul:[.20,.54,1],violeta:[.60,.28,1]},crystal=name=>({name,color:GLOW[name]});
const light=(x,y,of,r,power)=>({x:(x+.5)*Z,y:y*Z+UP,name:of.name,color:of.color,r,power});
/* What leans on the walls of the two rooms of passage, where the Fortaleza hangs torches and windows: cut-outs of the sheet, [name, dx, dy]. */
const lean=(stage,x,y,l)=>{for(const [n,dx,dy] of l)stage.stand.push({n,x:x+dx,y:y+dy});};
const camp=(stage,x,y,{role},i)=>{if(role==='torch'){const l={x,y:y-14,name:LAMP.name,color:LAMP.color,r:176,power:.95};stage.stand.push({prop:true,x:x-Z,y:y+2,w:2*Z,worn:false,light:l});}else lean(stage,x,y,[[['crates',-4,3],['barrel',40,5]],[['pick',14,1],['ore',-10,5]],[['shovel',-14,1],['rope_coil',10,5]],[['ore_big',-2,4]]][i-2]);};
const deep=(stage,x,y,{role},i)=>{if(y<6*Z){lean(stage,x,y,[['rock_needles',-14,3],['rock_spikes0',10,5]]);return;}if((i>>1)%2){lean(stage,x,y,[['crybig_violeta',0,3],['rock_mound0',-28,4],['cryc_violeta',26,5]]);stage.lights.push({x,y:y-26,...crystal('violeta'),r:118,power:.6});}else lean(stage,x,y,[['rock_needles',-18,2],['rock_heap',14,4],['rock_spikes1',-34,5]]);};
/* id: a look of the painter; dress: what leans on its walls; crystals: their colour; lit: [role, colour, height in cells, reach, power] of the free pieces that give light. */
const LOOK={
 antechamber:{id:'mina',dress:camp,sound:'base',lit:{column:[LAMP,1,150,.95]}},
 approach:{id:'profunda',dress:deep,sound:'base',lit:{sentinel:[crystal('azul'),.4,128,.72]}},
 talos:{id:'cristalina',crystals:'azul',sound:'none',lit:{'crystal-azul':[crystal('azul'),.4,120,.6]}},
 vesper:{id:'cristalina',crystals:'violeta',sound:'none',lit:{'crystal-violeta':[crystal('violeta'),.4,120,.6]}},
 balthor:{id:'cristalina',crystals:'violeta',sound:'none',bare:true},
 behemoth:{id:'cristalina',crystals:'azul',sound:'none',bare:true}};
/* door: cells that close behind Lyra; the others never change in the picture, whatever the game puts there (a gate that opens, an obstacle). */
function make(key,{matrix,gate,pieces=[],ornaments=[],door=[],start}){const look=LOOK[key],h=matrix.length,w=matrix[0].length,terrain=matrix.map(r=>r.map(v=>v===ROCK?ROCK:FLOOR)),keep=new Set(),near=(x,y)=>{for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)keep.add((x+a)+','+(y+b));};
 for(let i=-1;i<=gate.w;i++)near(gate.x+i,gate.y+1);for(const p of pieces)near(p.x,p.y);if(look.bare)for(let x=0;x<w;x++)for(let y=0;y<6;y++)keep.add(x+','+y);
 const middle=gate.x+(gate.w>>1),stage={stand:[],rails:[],lights:pieces.flatMap(p=>{const l=look.lit?.[p.role];return l?[light(p.x,p.y+1-l[1],l[0],l[2],l[3])]:[];})};
 if(look.dress){for(let y=0;y<h;y++)for(let x=0;x<w;x++)keep.add(x+','+y);ornaments.forEach((o,i)=>look.dress(stage,(o.x+.5)*Z,(o.y+1)*Z+UP,o,i));}
 if(key==='antechamber'){const cells=[];for(let y=gate.y+1;terrain[y]?.[middle]===FLOOR;y++)cells.push([middle,y]);stage.rails.push({cells,v:true,ends:['wall','buffer']});}
 return Object.freeze({map:{terrain,entry:{x:Math.floor(start.x/Z),y:Math.floor(start.y/Z)},environment:null},ground:terrain,regions:{at:terrain.map(r=>r.map(()=>0)),regions:[{id:0,identity:look.id,...(look.crystals?{color:{main:look.crystals}}:{})}]},
  gates:new Set(),walls:[],holes:[],doors:new Set(door.map(c=>c.x+','+c.y)),sound:look.sound,options:{keep,stage}});}
const made=new Map(),once=(key,build)=>{if(!made.has(key))made.set(key,build());return made.get(key);};
const antechamber=()=>once('antechamber',()=>make('antechamber',{matrix:Preparation.matrix(),gate:Preparation.layout.gate,pieces:Preparation.layout.pieces,ornaments:Preparation.layout.ornaments,start:Preparation.descriptor().start}));
/* room: one of AdventureBossRooms; boss: whose hall it is. */
const boss=(room,id)=>room.role==='approach'?once('approach',()=>make('approach',{...room,door:[],pieces:room.layout.pieces,ornaments:room.layout.ornaments})):LOOK[id]?once(id,()=>make(id,{...room,pieces:room.layout?.pieces??[]})):null;
return Object.freeze({LOOK,antechamber,boss,INDEX:Preparation.INDEX});});
