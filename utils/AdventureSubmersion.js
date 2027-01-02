/* Bodies that stand in shallow water: a picture only. It reads where the feet are and draws; it never touches position, speed, collision
 * or the order of the sprites. The look belongs to the terrain (depth, alpha, tint, ripples, splashes), so any theme can use it, and the
 * size to the body, so it serves Lyra and ground enemies alike. Whoever flies, or stands on a crossing, has no surface under it. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSubmersion=api;})(globalThis,function(){'use strict';
const ENTER=8,RIPPLE=.7,DROP=.4,EVERY=.16,MAX=160;
/* surface(x,y): the look of the water under a point of the world, or null. */
function create({surface,random=Math.random}){
 const bodies=new Map(),rings=[],drops=[];
 const splash=(b,look)=>{if(!look.splashes)return;const n=5+Math.round(b.width/8);for(let i=0;i<n&&drops.length<MAX;i++){const a=(i+.2+random()*.6)/n*Math.PI;drops.push({x:b.x+Math.cos(a)*b.width*.35,y:b.y,vx:Math.cos(a)*(20+random()*25),vy:-Math.sin(a)*(35+random()*35)-10,t:0});}rings.push({x:b.x,y:b.y,w:b.width*.6,t:0});};
 /* list: [{id,x,y,width,flies,airborne}], x and y at the feet. airborne: in the middle of a hop, so it only splashes when it comes down. */
 function step(dt,list){for(const l of [rings,drops])for(let i=l.length-1;i>=0;i--)if((l[i].t+=dt)>(l===rings?RIPPLE:DROP))l.splice(i,1);for(const d of drops){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=260*dt;}
  const here=new Set();for(const q of list){here.add(q.id);const now=q.flies||q.airborne?null:surface(q.x,q.y),old=bodies.get(q.id),b=old??{level:now?1:0,look:now,wet:!!now,x:q.x,y:q.y,wait:0};const moved=Math.hypot(q.x-b.x,q.y-b.y)>.05;Object.assign(b,{x:q.x,y:q.y,width:q.width});
   if(old&&!!now!==b.wet&&!q.airborne)splash(b,now??b.look);b.wet=!!now;if(now)b.look=now;b.level=Math.max(0,Math.min(1,b.level+(now?1:-1)*dt*ENTER));b.wait-=dt;if(now?.ripples&&moved&&b.wait<=0&&rings.length<MAX){b.wait=EVERY;rings.push({x:b.x,y:b.y,w:b.width*.45,t:0});}bodies.set(q.id,b);}
  for(const id of bodies.keys())if(!here.has(id))bodies.delete(id);}
 /* Under the sprites. */
 function ground(ctx,cx,cy){ctx.save();ctx.lineWidth=1;for(const r of rings){const k=r.t/RIPPLE;if(!surface(r.x,r.y))continue;ctx.globalAlpha=(1-k)*.55;ctx.strokeStyle='#e4f6ff';ctx.beginPath();ctx.ellipse(r.x-cx,r.y-cy,r.w*(.6+k*1.1),r.w*(.25+k*.45),0,0,Math.PI*2);ctx.stroke();}ctx.restore();}
 /* Over the sprites. */
 function front(ctx,cx,cy){ctx.save();ctx.fillStyle='#e4f6ff';for(const d of drops){ctx.globalAlpha=.85*(1-d.t/DROP);ctx.fillRect(Math.round(d.x-cx),Math.round(d.y-cy),2,2);}ctx.restore();}
 let layer=null;
 /* In place of the drawing of the sprite. box: its rectangle on the screen (body: the height of who does not fill it); paint(ctx): draws it, as always, in screen coordinates. */
 function draw(ctx,id,box,paint){const b=bodies.get(id);if(!b||!b.look||b.level<=0)return paint(ctx);const L=b.look,m=ctx.getTransform(),x=Math.floor(box.x)-2,y=Math.floor(box.y)-2,w=Math.ceil(box.w)+5,h=Math.ceil(box.h)+5,line=box.y+box.h-(box.body??box.h)*L.depth*b.level;
  layer??=document.createElement('canvas');const W=Math.ceil(w*m.a),H=Math.ceil(h*m.d);if(layer.width<W||layer.height<H){layer.width=Math.max(W,layer.width);layer.height=Math.max(H,layer.height);}const c=layer.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,layer.width,layer.height);c.setTransform(m.a,0,0,m.d,-x*m.a,-y*m.d);paint(c);
  c.setTransform(m.a,0,0,m.d,-x*m.a,-y*m.d);c.globalCompositeOperation='source-atop';c.globalAlpha=L.tintAlpha;c.fillStyle=L.tint;c.fillRect(x,line,w,h);c.globalAlpha=1;
  const part=(from,to,alpha)=>{ctx.save();ctx.beginPath();ctx.rect(x,from,w,to-from);ctx.clip();ctx.globalAlpha*=alpha;ctx.drawImage(layer,0,0,W,H,x,y,W/m.a,H/m.d);ctx.restore();};part(y,line,1);part(line,y+h,L.alpha);
  ctx.save();ctx.globalAlpha=.5*b.level;ctx.fillStyle='#e4f6ff';ctx.fillRect(Math.round(b.width?box.x+box.w/2-b.width/2:box.x),Math.round(line),Math.round(b.width||box.w),1);ctx.restore();}
 return Object.freeze({step,ground,front,draw,wet:id=>bodies.get(id)?.wet===true,level:id=>bodies.get(id)?.level??0,count:()=>({rings:rings.length,drops:drops.length}),clear(){bodies.clear();rings.length=drops.length=0;}});}
return Object.freeze({create});});
