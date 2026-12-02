/* Blue Moon — mímico 1A. Somente apresentação; nenhum comportamento, ataque ou colisão. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMMimicVisual=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const modes=Object.freeze({direct:Object.freeze([1,1]),inverse:Object.freeze([-1,-1]),'mirror-x':Object.freeze([-1,1]),'mirror-y':Object.freeze([1,-1])});
const vectors=[[0,1],[-1,0],[1,0],[0,-1]];
const names=Object.freeze(Object.keys(modes));
function transform(mode,x,y){const m=modes[mode];if(!m)throw Error('Modo mimético inválido: '+mode);return [x*m[0]||0,y*m[1]||0];}
function direction(mode,d){if(!vectors[d])throw Error('Direção inválida: '+d);const [x,y]=transform(mode,...vectors[d]);return vectors.findIndex(p=>p[0]===x&&p[1]===y);}
function pose(pc,mode,x,y,assets){
 if(!pc||!pc.scene||typeof pc.desenhar!=='function')throw Error('Sprite nativo necessário.');
 // Cópia superficial sem chamar construtor ou comportamento. Preserva os campos visuais.
 const scene=Object.create(pc.scene); scene.assets={img:name=>name==='hero'?assets.hero:name==='expressoes'?assets.expressoes:pc.scene.assets.img(name)};
 const [vx,vy]=transform(mode,pc.vx,pc.vy);
 return Object.assign(Object.create(Object.getPrototypeOf(pc)),pc,{scene,x,y,vx,vy,direcao:direction(mode,pc.direcao),props:{...pc.props},renderOffset:{...pc.renderOffset}});
}
function draw(ctx,pc,mode,x,y,assets){const shadow=pose(pc,mode,x,y,assets);ctx.save();try{pc.desenhar.call(shadow,ctx);}finally{ctx.restore();}}
// A espada é uma imagem independente de hero.png no motor; não registrar em spritesT nem chamar swordPose.
function swordPose(pc,sword,mode,x,y){const [dx,dy]=transform(mode,sword.x-pc.x,sword.y-pc.y);const [ox,oy]=transform(mode,sword.renderOffsetSword?.x||0,sword.renderOffsetSword?.y||0);return {x:x+dx,y:y+dy,direcao:direction(mode,sword.direcao),ox,oy,imgX:sword.imgX,imgY:sword.imgY};}
function drawSword(ctx,pc,sword,mode,x,y){if(!sword||sword._collisionExpired||sword.props?.modelo!=='espada'||(sword.pc&&sword.pc!==pc))return false;const s=swordPose(pc,sword,mode,x,y);ctx.save();try{ctx.translate(s.x-pc.scene.cameraX,s.y-pc.scene.cameraY);ctx.drawImage(pc.scene.assets.img(sword.imagem),144*s.imgX,192*s.imgY+s.direcao*48-1,48,48,-12.5+s.ox,-12.5+s.oy,25,25);}finally{ctx.restore();}return true;}
// Usado apenas na folha nativa de expressões, para não substituir expressoes.png.
const hues={direct:.59,inverse:.99,'mirror-x':.77,'mirror-y':.34};
function recolorExpression(image,mode,canvas=document.createElement('canvas')){if(!names.includes(mode))throw Error('Modo inválido');canvas.width=image.naturalWidth||image.width;canvas.height=image.naturalHeight||image.height;const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const im=c.getImageData(0,0,canvas.width,canvas.height),d=im.data;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],v=Math.max(r,g,b),lo=Math.min(r,g,b),s=v?(v-lo)/v:0;if(!d[i+3]||s<=.36||r<=g*1.45||r<=b*1.25||v!==r)continue;const h=((g-b)/(v-lo)+6)%6/6;if(h>=.045&&h<=.92)continue;const hv=hues[mode]*6,k=Math.floor(hv),f=hv-k,t=Math.min(.87,s*.86),a=v*(mode==='inverse'?.72:.96),p=a*(1-t),q=a*(1-f*t),z=a*(1-(1-f)*t);const rgb=[[a,z,p],[q,a,p],[p,a,z],[p,q,a],[z,p,a],[a,p,q]][k%6];d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2];}c.putImageData(im,0,0);return canvas;}
return Object.freeze({names,modes,transform,direction,pose,draw,swordPose,drawSword,recolorExpression});
});
