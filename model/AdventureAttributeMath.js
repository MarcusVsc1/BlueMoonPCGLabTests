/* Matemática pura da progressão da Aventura. Sem dependência de cena, HUD ou combate. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureAttributeMath=api;})(globalThis,function(){
 'use strict';
 const definitions=Object.freeze([
 {id:'hp',label:'Vida máxima',base:105,step:5,growth:5,min:1,description:'Quantidade máxima de vida da Lyra.'},
 {id:'physicalAttack',label:'Ataque físico',base:21,step:1,growth:1,min:0,description:'Dano dos ataques físicos, como a espada.'},
 {id:'magicAttack',label:'Ataque mágico',base:23,step:1,growth:1,min:0,description:'Dano dos ataques mágicos. A Mana do ponto já vem preenchida.'},
 {id:'physicalDefense',label:'Defesa',base:5,step:1,growth:1,min:0,description:'Redução do dano recebido.'},
 // pointsFrom: cada ponto manual nesse outro atributo também soma step aqui (15K.7.4E.1B). Só pontos: nível, itens e habilidades não contam.
 {id:'maxMana',label:'Mana máxima',base:50,growth:0,pointsFrom:Object.freeze({id:'magicAttack',step:2}),min:1,description:'Quantidade máxima de mana da Lyra.'},
 {id:'movementSpeed',label:'Velocidade',base:100,growth:0,min:25,percent:true,description:'Velocidade relativa de deslocamento.'},
 {id:'attackSpeed',label:'Destreza',base:100,growth:0,min:25,percent:true,description:'Velocidade relativa dos ataques.'},
 {id:'cooldownReduction',label:'Redução de recarga',base:0,growth:0,min:-100,max:75,percent:true,description:'Encurta a recarga da magia e a carga de Concentração.'}
 ].map(Object.freeze));
 // Mesma fórmula, duas escalas: defenseConstant é a dos inimigos (padrão de damage); playerDefenseConstant, a do dano recebido por Lyra.
 const config=Object.freeze({defenseConstant:100,playerDefenseConstant:100/3,minimumDamage:1,/* negative: a longer recharge, at most twice the base */minCooldownReduction:-100,maxCooldownReduction:75});
 const finite=(n,name)=>{if(!Number.isFinite(n))throw new TypeError(name+' deve ser finito.');return n;};
 const nonnegative=(n,name)=>{finite(n,name);if(n<0)throw new RangeError(name+' deve ser não negativo.');return n;};
 const integer=(n,name,min=0)=>{if(!Number.isSafeInteger(n)||n<min)throw new RangeError(name+' inválido.');return n;};
 const clamp=(v,min,max=Infinity)=>Math.max(min,Math.min(max,v));
 const round=(n,places=0)=>{const f=10**places;return finite(Math.round(n*f)/f,'resultado');};
 // Bônus antigos em atributos de taxa são pontos percentuais. Somente percentBonus
 // explícito é multiplicador relativo, aplicado depois das parcelas aditivas.
 function compose(def,{level=1,spent=0,linkedSpent=0,equipmentBonus=0,skillBonus=0,statusBonus=0,percentBonus=0}={}){
  integer(level,'nível',1);integer(spent,'pontos');integer(linkedSpent,'pontos vinculados');finite(equipmentBonus,'bônus de equipamento');finite(skillBonus,'bônus de habilidade');finite(statusBonus,'bônus de status');finite(percentBonus,'bônus percentual');
  if(!def.step&&spent!==0)throw new RangeError('Atributo não distribuível: '+def.id);
  if(def.id==='cooldownReduction'&&percentBonus!==0)throw new RangeError('Recarga usa somente pontos percentuais.');
  const growth=(level-1)*def.growth,invested=spent*(def.step||0)+linkedSpent*(def.pointsFrom?.step??0);
  const subtotal=def.base+growth+invested+equipmentBonus+skillBonus+statusBonus;
  const rawValue=finite(subtotal*Math.max(0,1+percentBonus/100),'atributo');
  const value=round(clamp(rawValue,def.min,def.max),def.percent?2:0);
  return {...def,level,spent,growthBonus:growth,invested,equipmentBonus,skillBonus,statusBonus,percentBonus,subtotal,rawValue,value};
 }
 function movement(base,speed){return finite(nonnegative(base,'velocidade base')*clamp(finite(speed,'velocidade'),25)/100,'velocidade final');}
 function attackInterval(base,dexterity){return nonnegative(base,'intervalo base')/(clamp(finite(dexterity,'destreza'),25)/100);}
 function cooldown(base,reduction){return nonnegative(base,'recarga base')*(1-clamp(finite(reduction,'redução'),config.minCooldownReduction,config.maxCooldownReduction)/100);}
 function mitigation(defense,k=config.defenseConstant){nonnegative(defense,'defesa');finite(k,'constante de defesa');if(k<=0)throw new RangeError('Constante de defesa deve ser positiva.');return 1-1/(1+defense/k);}
 function damage(raw,defense,k=config.defenseConstant){nonnegative(raw,'dano');mitigation(defense,k);if(raw===0)return 0;return Math.max(config.minimumDamage,Math.round(raw/(1+defense/k)));}
 return Object.freeze({definitions,config,compose,movement,attackInterval,cooldown,mitigation,damage});
});
