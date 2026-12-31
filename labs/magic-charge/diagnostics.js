/* Laboratory of the magic charge — what the rules see, over the game, only when asked. */
(function(root){'use strict';
function draw(s,lab){const c=s.ctx,X=s.cameraX,Y=s.cameraY,box=(b,color)=>{c.strokeStyle=color;c.strokeRect(b.x-b.w/2-X,b.y-b.h/2-Y,b.w,b.h);};c.save();c.lineWidth=1;c.font='bold 10px monospace';c.textAlign='center';
 for(const e of s.spritesE)box(CollisionSystem.box(e,'hurtBox'),root.BMAdventureShieldCounter?.magicImmune(s,e)?'#ff5f5f':'#54e98b');box(CollisionSystem.box(s.pc),'#ffffff');
 for(const t of s.spritesT)if(t._magic&&!t._collisionExpired){const n=t._magic.size;box({x:t.x,y:t.y,w:n,h:n},'#ffe04a');const w=CollisionSystem.box(t);if(w.w!==n)box(w,'#ff9d3a');}
 for(const l of lab.log){const age=lab.clock-l.t;if(age>.6)continue;c.globalAlpha=1-age/.8;
  if(l.type==='blast'){c.strokeStyle='#ff4dd8';c.beginPath();c.arc(l.x-X,l.y-Y,48,0,Math.PI*2);c.stroke();for(const h of l.hits){c.beginPath();c.moveTo(l.x-X,l.y-Y);c.lineTo(h.x-X,h.y-Y);c.stroke();}}
  else if(l.type==='direct'){c.fillStyle='#fff';c.fillText(l.order+'º',l.ex-X,l.ey-Y+22);}}
 c.restore();}
const f=(v,n=2)=>Number(v).toFixed(n).replace('.',',');
function text(lab){const s=lab.scene,p=s?.pc,ch=lab.charge,last=type=>lab.log.findLast(l=>l.type===type),k=lab.cost(),shot=last('shot'),d=last('direct'),b=last('blast'),x=last('cancel'),look=lab.cfg;if(!p)return '';
 const cast=shot?lab.log.filter(l=>l.cast===shot.cast):[],snd=lab.sound.log().filter(l=>l.event).slice(-3).map(l=>`${l.event}: ${l.file}`);
 return [`carga ${ch.time===null?'—':f(ch.time)+' s'} · estágio ${ch.stage} de ${lab.stages()} · tempos ${lab.times().map(v=>f(v,1)).join(' / ')} s`,`recarga ${f(Math.max(0,p.spCD))} s · trava ${f(Math.max(0,p.charStop,p.globalCD))} s · Mana ${Math.floor(p.mana)} · HP ${Math.ceil(p.vidas)}`,
  `conjuração ${shot?`#${shot.cast} (estágio ${shot.stage})`:'—'} · diretos ${cast.filter(l=>l.type==='direct').map(l=>`${l.order}º ${l.damage} (×${f(l.factor)})`).join(', ')||'—'}`,`explosões ${cast.filter(l=>l.type==='blast').map(l=>l.hits.map(h=>h.damage).join('+')||'sem outros').join(' | ')||'—'}`,
  `último cancelamento: ${x?x.reason:'—'}`,`aparência: carga ${look.charge}, paleta ${look.palette}, projétil ${look.projectile}, explosão ${look.explosion}`,`sons: ${snd.join(' · ')||'—'}`,`custo do efeito ${f(k.mean,3)} ms (JS, média) de ${f(k.total)} ms por quadro · efeitos ativos ${lab.art.status().effects}`].join('\n');}
root.BMMagicLabDiagnostics=Object.freeze({draw,text});})(globalThis);
