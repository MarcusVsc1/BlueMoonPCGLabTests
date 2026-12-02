'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),api=require('../../utils/MimicVisual');
let checks=0;const check=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
const expected={direct:[0,1,2,3],inverse:[3,2,1,0],'mirror-x':[0,2,1,3],'mirror-y':[3,1,2,0]};
for(const mode of api.names){for(let d=0;d<4;d++)check(api.direction(mode,d),expected[mode][d]);check(api.transform(mode,3,-4),[3*api.modes[mode][0],-4*api.modes[mode][1]]);}
const env=vm.createContext({BMAbyss:{drawFalling:()=>false}});vm.runInContext(fs.readFileSync(path.join(root,'Sprite.js'),'utf8'),env,{filename:'Sprite.js'});const Sprite=env.Sprite;assert.equal(typeof Sprite,'function');
const original={naturalWidth:576,naturalHeight:384,id:'original'},hurt={naturalWidth:576,naturalHeight:384,id:'hurt'},object={naturalWidth:576,naturalHeight:384,id:'object'},copy={naturalWidth:576,naturalHeight:384,id:'copy'},copyHurt={width:576,height:384,id:'copyHurt'};
const scene={cameraX:8,cameraY:16,w:576,h:384,assets:{img:n=>({hero:original,expressoes:hurt,object}[n])}};
const pc=new Sprite({x:100,y:150,w:12,h:12,imagem:'hero',props:{tipo:'pc'},scene,vidas:7,maxVidas:7});
function mock(){let stack=0,draws=[],translates=[];return {draws,translates,globalAlpha:1,save(){stack++;},restore(){stack--;assert(stack>=0);},translate(...a){translates.push(a);},drawImage(...a){draws.push(a);},fillRect(){},balanced:()=>stack===0};}
for(const mode of api.names)for(let d=0;d<4;d++)for(const state of ['walk0','walk1','walk2','idle','sword','magic','hurt','lava','blocked']){
 Object.assign(pc,{direcao:d,vx:135,vy:0,frame:2,imune:0,atingido:0,charStop:0,_bmLavaHit:0});
 if(state.startsWith('walk'))pc.frame=Number(state.slice(-1));if(state==='idle')pc.vx=0;if(state==='sword'||state==='magic'){pc.vx=0;pc.charStop=.2;}if(state==='hurt'){pc.vx=0;pc.imune=2;pc.atingido=.3;}if(state==='lava')pc._bmLavaHit=.3;if(state==='blocked')pc.frame=2; // no displacement, but intended velocity remains
 const before={x:pc.x,y:pc.y,frame:pc.frame,direcao:pc.direcao,vx:pc.vx,vidas:pc.vidas,scene:pc.scene};
 const a=mock(),b=mock();pc.desenhar(a);api.draw(b,pc,mode,230,250,{hero:copy,expressoes:copyHurt});check(a.draws.length,1);check(b.draws.length,1);const q=a.draws[0],r=b.draws[0],damage=state==='hurt'||state==='lava';check(r[0],damage?copyHurt:copy);check(r[1],q[1]);check(r[2],damage?q[2]:q[2]+(expected[mode][d]-d)*48);check(r.slice(3),q.slice(3));check(b.balanced(),true);check({x:pc.x,y:pc.y,frame:pc.frame,direcao:pc.direcao,vx:pc.vx,vidas:pc.vidas,scene:pc.scene},before);
}
for(const mode of api.names)for(let d=0;d<4;d++){
 const sword={pc,x:pc.x+12,y:pc.y-7,direcao:d,imgX:3,imgY:1,imagem:'object',props:{modelo:'espada'},renderOffsetSword:{x:2,y:3}};const ctx=mock();const s=api.swordPose(pc,sword,mode,230,250);check([s.x,s.y,s.direcao,s.ox,s.oy],[230+12*api.modes[mode][0],250-7*api.modes[mode][1],expected[mode][d],2*api.modes[mode][0],3*api.modes[mode][1]]);check(api.drawSword(ctx,pc,sword,mode,230,250),true);check(ctx.draws[0].slice(0,5),[object,432,191+48*s.direcao,48,48]);check(ctx.balanced(),true);sword._collisionExpired=true;check(api.drawSword(ctx,pc,sword,mode,230,250),false);
}
console.log(JSON.stringify({passed:true,checks,nativeSource:'Sprite.js',cases:144,swordCases:16},null,2));
