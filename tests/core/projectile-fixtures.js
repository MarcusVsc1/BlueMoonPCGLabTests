'use strict';
const assert=require('node:assert/strict');
const {collision}=require('./isolated-loader');
const draws=[],stack=[];
const ctx={globalAlpha:1,x:0,y:0,save(){stack.push([this.globalAlpha,this.x,this.y]);},restore(){[this.globalAlpha,this.x,this.y]=stack.pop();},translate(x,y){this.x+=x;this.y+=y;},drawImage(img,sx,sy,sw,sh,x,y,w,h){assert.ok([sx,sy,sw,sh,x,y,w,h].every(Number.isFinite));draws.push({alpha:this.globalAlpha,x:this.x+x+16,y:this.y+y+16});}};
const {C,run}=collision({ctx},['utils/DrawingUtils.js']);const draw=run('desenhaTiro');
function fixture(type=6,opts={}){const map={SIZE:32,COLUMNS:6,LINES:5,cells:Array.from({length:6},()=>Array.from({length:5},()=>({tipo:0})))};map.cells[2][1].tipo=type;const scene={map,stageIndex:0,spritesT:[],spritesTE:[],toRemove:[],ctx,cameraX:10,cameraY:12,assets:{img:()=>({})}};const s={scene,x:48,y:48,w:12,h:12,vx:220,vy:0,frame:0,opacity:1,imagem:'flame',imgX:0,imgY:1,direcao:2,props:{tipo:'tiro',modelo:'fireball'},desenhar:draw,...opts};scene[s.props.tipo==='tiro'?'spritesT':'spritesTE'].push(s);return {map,scene,s};}
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function hit(f,dt=.2){C.moveProjectile(f.s,dt);C.cleanupProjectiles(f.scene,dt);return f.s._stationaryFade;}
module.exports={C,fixture,hit,eq,draws,stack,ctx};
