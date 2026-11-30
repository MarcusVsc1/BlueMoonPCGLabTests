'use strict';
const assert=require('node:assert/strict');const {C,fixture,hit,eq}=require('./core/projectile-fixtures');
let count=0;function test(name,fn){fn();count++;console.log('OK '+name);}
for(const type of [6,7,10,11,12,13])test('impacto e fade estacionario tile '+type,()=>{const f=fixture(type),fade=hit(f);assert.ok(fade);eq(f.s.x,58);assert.equal(f.s._projectileImpact.kind,[7,10].includes(type)?'barrier':'wall');assert.ok(f.s._collisionExpired);assert.equal(f.scene.toRemove.length,0);assert.equal(f.s.vx,0);assert.equal(f.s.vy,0);assert.equal(C.intersects(f.s,{x:58,y:48,w:12,h:12}),false);C.tickStationaryProjectile(f.s,.175);eq(f.s.x,58);eq(f.s.opacity,.5);C.tickStationaryProjectile(f.s,.175);assert.equal(f.scene.toRemove[0],f.s);C.tickStationaryProjectile(f.s,1);assert.equal(f.scene.toRemove.length,1);});
for(const type of [-1,8,9])test('projeteis atravessam vazio/buraco '+type,()=>{const f=fixture(type);assert.equal(hit(f),undefined);eq(f.s.x,92);assert.ok(!f.s._collisionWall);assert.equal(f.scene.toRemove.length,0);});
test('alvo anterior a parede, nunca atras',()=>{const f=fixture();C.moveProjectile(f.s,.2);assert.ok(C.intersects(f.s,{x:45,y:48,w:8,h:8}));assert.ok(!C.intersects(f.s,{x:110,y:48,w:12,h:12}));C.cleanupProjectiles(f.scene,.2);assert.ok(!C.intersects(f.s,{x:58,y:48,w:12,h:12}));});
test('alvo ja atingido nao inicia fade duplicado',()=>{const f=fixture();C.moveProjectile(f.s,.2);f.scene.toRemove.push(f.s);C.cleanupProjectiles(f.scene,.2);assert.equal(f.s._stationaryFade,undefined);assert.equal(f.scene.toRemove.length,1);});
test('limite do mapa remove sem fade',()=>{const f=fixture(0,{x:170});assert.equal(hit(f),undefined);assert.equal(f.s._projectileImpact.kind,'bounds');assert.ok(f.scene.toRemove.includes(f.s));});
test('atravessa intencional preservado',()=>{const f=fixture(6,{atravessa:1});assert.equal(hit(f),undefined);eq(f.s.x,92);});
test('parede de arena bloqueia mesmo atravessa',()=>{const f=fixture(13,{atravessa:1});assert.ok(hit(f));eq(f.s.x,58);});
test('espada nao entra na dissipacao',()=>{const f=fixture(6,{props:{tipo:'tiro',modelo:'espada'}});assert.equal(hit(f),undefined);assert.equal(f.scene.toRemove.length,0);});
test('tiro lento nao avanca durante fade',()=>{const f=fixture(6,{vx:20});assert.ok(hit(f,1));C.tickStationaryProjectile(f.s,.1);eq(f.s.x,58);});
console.log(count+' testes de projeteis aprovados.');
