/* Laboratory of the magic charge — choices of the panel and their address. Not part of the game. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../../utils/AdventureMagicArt'):root.BMAdventureMagicArt,common?require('../../model/AdventureMagicCharge'):root.BMAdventureMagicCharge,common?require('./scenarios'):root.BMMagicLabScenarios,common?require('./sounds'):root.BMMagicLabSounds);if(common)module.exports=api;else root.BMMagicLabOptions=api;})(globalThis,function(Art,Charge,Scenarios,Sounds){'use strict';
const TIMES=Object.freeze({A:[.6,1.2],B:[.8,1.6],C:[1,2],D:[1.2,2.4],E:[1.4,2.8],F:[.8,2.2]});
const LABEL={A:'Rápida',B:'Intermediária',C:'Moderada',D:'Lenta',E:'Prolongada',F:'Assimétrica (prioritária)'};
const HITBOX=Object.freeze({A:[12,12,12],B:[12,14,16],C:[12,15,18]});
const sec=v=>String(v).replace('.',',');
const named=set=>Object.fromEntries(Object.entries(set).map(([k,v])=>[k,(k.length<2?k+' · ':'')+v.name])),levels={0:'Ausente',1:'Nível I',2:'Nível II',3:'Nível III'},yes={1:'Sim',0:'Não'};
/* mount: rebuilds the room; group: heading in the panel; number/text: free entry. */
const options=Object.freeze({
 focus:{group:'Regras',title:'Concentração',mount:true,values:levels,base:'3'},
 pierce:{group:'Regras',title:'Perfuração',mount:true,values:levels,base:'0'},
 times:{group:'Regras',title:'Tempos de carga',values:{...Object.fromEntries(Object.entries(TIMES).map(([k,t])=>[k,`${k} · ${LABEL[k]} ${sec(t[0])} / ${sec(t[1])} s`])),X:'Personalizados'},base:'F'},
 t1:{group:'Regras',title:'Personalizado: 1º estágio (s)',number:[.1,5],base:'0.8'},
 t2:{group:'Regras',title:'Personalizado: 2º estágio (s)',number:[.2,9],base:'2.2'},
 hit:{group:'Regras',title:'Hitbox (inimigos)',values:Object.fromEntries(Object.entries(HITBOX).map(([k,v])=>[k,k+' · '+v.join(' / ')])),base:'B'},
 wall:{group:'Regras',title:'Hitbox (paredes)',values:{fixa:'Sempre 12 px',acompanha:'Igual à dos inimigos'},base:'fixa'},
 over:{group:'Regras',title:'Sobrecarga simulada',values:{0:'Desligada',15:'+15%',30:'+30%'},base:'0'},
 cooldown:{group:'Regras',title:'Recarga da magia',values:{real:'Real',curta:'Curta (só para comparar)'},base:'real'},
 charge:{group:'Aparência',title:'Carregamento',values:named(Art.charges),base:'D'},
 palette:{group:'Aparência',title:'Paleta',values:named(Art.palettes),base:'B'},
 power:{group:'Aparência',title:'Intensidade',values:{1:'Discreta',2:'Moderada',3:'Elaborada'},base:'2'},
 projectile:{group:'Aparência',title:'Projétil carregado',values:named(Art.projectiles),base:'aderente'},
 size:{group:'Aparência',title:'Tamanho visual',values:Object.fromEntries(Object.keys(Art.SIZES).map(k=>[k,k.split('-').join(' / ')+'%'])),base:'100-125-150'},
 explosion:{group:'Aparência',title:'Explosão',values:named(Art.explosions),base:'C'},
 time:{group:'Aparência',title:'Duração da explosão',values:{'0.2':'0,20 s','0.28':'0,28 s','0.35':'0,35 s','0.42':'0,42 s','0.5':'0,50 s'},base:'0.35'},
 sound:{group:'Som',title:'Conjunto sonoro',values:{...named(Sounds.sets),0:'Só os sons atuais do jogo'},base:'B'},
 volume:{group:'Som',title:'Volume dos efeitos',values:{0:'Mudo','0.25':'25%','0.5':'50%','0.75':'75%',1:'100%'},base:'1'},
 scene:{group:'Cenário',title:'Situação',mount:true,values:Object.fromEntries(Object.entries(Scenarios.list).map(([k,v],i)=>[k,(i+1)+' · '+v.name])),base:'individual'},
 theme:{group:'Cenário',title:'Temática',mount:true,values:Object.fromEntries(Object.entries(Scenarios.themes).map(([k,v])=>[k,v.name])),base:'fortaleza'},
 seed:{group:'Cenário',title:'Seed (combate livre)',mount:true,text:true,base:'2026'},
 still:{group:'Cenário',title:'Alvos',values:{1:'Imóveis',0:'Livres'},base:'1'},
 hp:{group:'Cenário',title:'HP ilimitado dos alvos',mount:true,values:yes,base:'1'},
 life:{group:'Lyra',title:'HP ilimitado',values:yes,base:'1'},
 mana:{group:'Lyra',title:'Mana ilimitada',values:yes,base:'1'},
 vitality:{group:'Lyra',title:'Vitalidade',mount:true,values:levels,base:'0'},
 steps:{group:'Lyra',title:'Passos ligeiros',mount:true,values:levels,base:'0'},
 mastery:{group:'Lyra',title:'Maestria da espada',mount:true,values:levels,base:'0'},
 auto:{group:'Demonstração',title:'Disparo automático',values:{0:'Combate manual',ciclo:'Normal, menor e máxima',normal:'Só normal',menor:'Só carga menor',maxima:'Só carga máxima',toques:'Toques de 50 a 200 ms',cancelar:'Carga cancelada pela espada',alternar:'Espada e magia alternadas'},base:'0'},
 walk:{group:'Demonstração',title:'Deslocamento',values:{manual:'Manual',lateral:'Vai e volta na lateral',frente:'Vai e volta à frente',giro:'Quatro direções'},base:'manual'},
 dir:{group:'Demonstração',title:'Direção inicial',values:{2:'Direita',1:'Esquerda',0:'Baixo',3:'Cima'},base:'2'},
 speed:{group:'Apresentação',title:'Velocidade',values:{1:'Normal','0.5':'50%','0.25':'25%','0.1':'10%'},base:'1'},
 scale:{group:'Apresentação',title:'Tela',values:{1:'Escala nativa',2:'Ampliada 2×, sem suavização',3:'Ampliada 3×, sem suavização'},base:'1'},
 diag:{group:'Apresentação',title:'Diagnóstico',values:{0:'Desligado',1:'Ligado'},base:'0'},
 pair:{group:'Comparação',title:'Alternar tempos com',values:Object.fromEntries(Object.keys(TIMES).map(k=>[k,k+' · '+TIMES[k].map(sec).join(' / ')+' s'])),base:'C'}
});
const allowed=(o,v)=>o.number?Number.isFinite(Number(v))&&v!==''&&Number(v)>=o.number[0]&&Number(v)<=o.number[1]:o.text?/^[\w-]{1,24}$/.test(v):Object.hasOwn(o.values,v);
/* What a scenario needs is only a suggestion: the address and the panel win. */
function config(search=''){const q=new URLSearchParams(search),c={};for(const [k,o] of Object.entries(options)){const v=q.get(k);c[k]=v!==null&&allowed(o,v)?v:o.base;}
 for(const [k,v] of Object.entries(Scenarios.list[c.scene].with??{}))if(!q.has(k))c[k]=v;
 if(!Charge.valid([Number(c.t1),Number(c.t2)])){c.t1=options.t1.base;c.t2=options.t2.base;}
 c.picks={};for(const e of Object.keys(Sounds.events)){const v=q.get('som_'+e);if(v!==null&&(v==='nenhum'||Object.hasOwn(Sounds.files,v)))c.picks[e]=v;}
 return c;}
function address(c,search=''){const q=new URLSearchParams(search);for(const e of [...q.keys()])if(e.startsWith('som_'))q.delete(e);const own=Scenarios.list[c.scene].with??{};
 for(const [k,o] of Object.entries(options))if(c[k]===(own[k]??o.base))q.delete(k);else q.set(k,c[k]);for(const [e,v] of Object.entries(c.picks))q.set('som_'+e,v);return q;}
/* The scenario brings its own needs and gives back what the former one had changed. */
function choose(old,values){const next={...old,...values,picks:{...(values.picks??old.picks)}};
 if('scene' in values){for(const k of Object.keys(Scenarios.list[old.scene].with??{}))if(!(k in values))next[k]=options[k].base;for(const [k,v] of Object.entries(Scenarios.list[next.scene].with??{}))if(!(k in values))next[k]=v;}
 for(const [k,o] of Object.entries(options))if(!allowed(o,next[k]))next[k]=old[k];if(!Charge.valid([Number(next.t1),Number(next.t2)])){next.t1=old.t1;next.t2=old.t2;}return next;}
const timesOf=c=>c.times==='X'?[Number(c.t1),Number(c.t2)]:TIMES[c.times];
const defaults=()=>config('');
return Object.freeze({options,TIMES,HITBOX,config,address,choose,timesOf,defaults});});
