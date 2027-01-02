/* First-generation variant attributes. Pure projection and one-time spawn application. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureElitePlan'):root.BMAdventureElitePlan);if(common)module.exports=api;else root.BMAdventureVariantBalance=api;})(globalThis,function(Policy){
'use strict';
const config=Object.freeze({hp:2,damage:1.5,defense:1.5});
const firstGeneration=new Set(['caveira-retorno','morcego-aceleracao','diabinho-investida','ogro-impacto','escudeiro-contraataque','necromante-reanimacao','slime-gosma']);
const rules=Object.freeze(Object.fromEntries(Policy.catalog.filter(v=>firstGeneration.has(v.id)).map(v=>[v.id,Object.freeze({kind:v.kind,...config})])));
const fields=['hp','damage','defense'];
function project(p){if(!p?.variantId||!Object.hasOwn(rules,p.variantId))return null;const r=rules[p.variantId];if(p.kind!==r.kind||!['elite','common'].includes(p.variantClassification)||!fields.every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||p.hp<1)throw new Error('Plano de atributos da variante inválido: '+p.variantId);return Object.freeze(Object.fromEntries(fields.map(k=>[k,Math.round(p[k]*r[k])])));}
function apply(e,p){if(!e||e.props?.summoned||e._bmDebugSpawn||!p?.variantId)return false;const next=project(p);if(!next)return false;if(e._bmAdventureVariant!==p.variantId||e._bmAdventureVariantClassification!==p.variantClassification||e._bmAdventureEnemyKind!==p.kind)throw Error('Variante não registrada antes do balanceamento: '+p.variantId);if(e._bmAdventureVariantBalance){if(e._bmAdventureVariantBalance.id!==p.variantId)throw Error('Tentativa de substituir variante balanceada');return false;}
 if(e.maxVidas!==p.hp||e.vidas!==p.hp||e._bmAdventureContactDamage!==p.damage||e._bmAdventureDefense!==p.defense)throw Error('Atributos de origem divergentes: '+p.variantId);
 const base=Object.freeze(Object.fromEntries(fields.map(k=>[k,p[k]])));e.maxVidas=e.vidas=next.hp;e._bmAdventureContactDamage=next.damage;e._bmAdventureDefense=next.defense;e._bmAdventureVariantBalance=Object.freeze({id:p.variantId,base,final:next});return true;
}
// Budget stays nominal in this stage. Measure raw stat pressure, not an inferred DPS or difficulty score.
function audit(entries){const base={cost:0,hp:0,damage:0,defense:0},actual={...base};let variants=0,reassemblyHp=0;for(const p of entries||[]){const a=project(p);if(a)variants++;for(const k of ['cost',...fields]){const v=Number(p[k])||0;base[k]+=v;actual[k]+=a&&k!=='cost'?a[k]:v;}if(p.variantId==='caveira-retorno'&&a)reassemblyHp+=Math.ceil(a.hp*.5);}return {base,actual,variants,reassemblyHp};}
return Object.freeze({config,rules,project,apply,audit});
});
