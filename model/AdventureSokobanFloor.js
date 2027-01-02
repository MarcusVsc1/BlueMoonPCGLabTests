/* Visual projection of the exact native box movement domain. No terrain edits. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSokobanFloor=api;})(globalThis,function(root){'use strict';
 const floors=new WeakMap(),key=(x,y)=>`${x},${y}`;
 const texture=typeof root.Image==='function'?new root.Image():null;
 if(texture)texture.src='assets/AdventureSokobanFloor.png';
 function register(map,puzzle){if(!map||!puzzle?._bmAdventureSokoban)throw Error('Piso Sokoban invalido');let cells=floors.get(map);if(!cells){cells=new Set();floors.set(map,cells);}for(const q of puzzle.room.cells)cells.add(key(q.x,q.y));}
 function contains(scene,x,y){return !!scene?._bmAdventure&&!!floors.get(scene.map)?.has(key(x,y));}
 // During the native wall fade, draw the destination floor UNDER the fading wall. The Caverns paint their own ground and melt the walls themselves.
 function drawBase(grid,ctx,scene,x,y){if(scene.map!==grid||!contains(scene,x,y)||root.BMAdventureCavernRuntime?.holds(scene))return false;
  const z=grid.SIZE,dx=x*z-scene.cameraX,dy=y*z-scene.cameraY;
  if(texture?.complete&&texture.naturalWidth>0)ctx.drawImage(texture,0,0,48,48,dx,dy,z,z);
  else{ctx.save();try{ctx.fillStyle='#707d75';ctx.fillRect(dx,dy,z,z);ctx.strokeStyle='#434d48';ctx.beginPath();ctx.moveTo(dx+z/2,dy);ctx.lineTo(dx+z,dy+z/2);ctx.lineTo(dx+z/2,dy+z);ctx.lineTo(dx,dy+z/2);ctx.closePath();ctx.stroke();}finally{ctx.restore();}}
  return true;
 }
 function draw(grid,ctx,scene,x,y){return [0,7].includes(grid.cells[x]?.[y]?.tipo)&&drawBase(grid,ctx,scene,x,y);}
 return Object.freeze({register,contains,draw,drawBase});
});
