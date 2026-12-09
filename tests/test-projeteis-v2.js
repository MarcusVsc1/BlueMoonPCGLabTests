'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {C,fixture,hit,eq,draws,stack,ctx}=require('./core/projectile-fixtures');
let count=0;function test(n,f){f();count++;console.log('OK '+n);}
for(const fps of [30,60,120])for(const tipo of ['tiro','tiroE','tiroQ'])test('fade renderizado '+fps+' FPS '+tipo,()=>{const f=fixture(6,{props:{tipo,modelo:'fireball'},opacity:.8});assert.ok(hit(f));const list=tipo==='tiro'?f.scene.spritesT:f.scene.spritesTE;assert.equal(list[0],f.s);let prev=.8,n=0;draws.length=0;while(!f.scene.toRemove.includes(f.s)&&n<fps){f.s.desenhar(ctx);const d=draws.at(-1);eq(d.x,48);eq(d.y,36);assert.ok(d.alpha<=prev+1e-9);prev=d.alpha;eq(ctx.globalAlpha,1);C.tickStationaryProjectile(f.s,1/fps);C.cleanupProjectiles(f.scene,1/fps);n++;}assert.ok(n>=Math.floor(.35*fps)&&n<=Math.ceil(.35*fps)+1);assert.ok(f.scene.toRemove.includes(f.s));eq(f.s.opacity,0);assert.equal(stack.length,0);});
test('opacidade original e toggled preservados no inicio',()=>{const f=fixture(6,{toggled:true,opacity:.9});assert.ok(hit(f));eq(f.s.opacity,.5);assert.equal(f.s.toggled,false);C.tickStationaryProjectile(f.s,.175);eq(f.s.opacity,.25);});
test('fade pertence ao sprite, nao vaza para nova cena',()=>{const a=fixture(),b=fixture();hit(a);assert.equal(b.s._stationaryFade,undefined);assert.equal(C.tickStationaryProjectile(b.s,.2),false);assert.equal(b.scene.toRemove.length,0);});
test('Scene real: movimento, relógios locais, fade e desenho',()=>require('./core/projectile-scene-behavior').test());
console.log(count+' testes de renderizacao de projeteis aprovados.');
