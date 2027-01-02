/* Adventure-specific lifecycle; native mimic objectives, visuals and motion remain shared. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMimicRuntime=api;})(globalThis,function(root){'use strict';
const mounted=new WeakMap();
function level(){const q=new URLSearchParams(root.location?.search||'');if(q.get('bmAdventurePuzzle')!=='mimic')return null;const n=Number(q.get('bmAdventureMimicLevel')??1);if(!Number.isInteger(n)||n<1||n>4)throw Error('bmAdventureMimicLevel deve ser 1–4');return n;}
function record(s){return s?._bmAdventure&&s.map?mounted.get(s.map)??null:null;}
 function speed(s){const r=record(s);if(!r||r.completed)return null;const I=root.BMAdventurePuzzleCombatIsolation;return I?.inside(s)&&I.region(s).kind==='mimic'?r.referenceSpeed:null;}
 function contact(s,pc){if(pc.imune>0||pc.vidas<=0)return;root.BMAdventureCombat.mimicContact(s);s.assets.play('damage');if((typeof BMGameOver!=='undefined'?BMGameOver:root.BMGameOver).fatal(s,'Mímico'))return;pc.imune=2;pc.atingido=.3;}
 function mount(s,p,R=root.BMMimicDungeonRuntime,I=root.BMAdventurePuzzleCombatIsolation){if(!p||p.status!=='planned'||p.mapId!==s._bmAdventure?.mapIndex)throw Error('Plano de Mimico incompatível');if(mounted.has(s.map))return mounted.get(s.map);
  const stage=s.estagio,map=s.map,layout=p.layout;const referenceSpeed=p.body?.standardSpd??s.pc.standardSpd??135;if(!Number.isFinite(referenceSpeed)||referenceSpeed<=0)throw Error('Velocidade certificada invalida');
   const room={id:'adventure-mimic',cells:[],roomWidth:p.rect.w,roomHeight:p.rect.h};
   if(p.kind==='mimic-passage'){
    const r=MimicPathAgent.mount(s,stage,room,layout,{stageIndex:s.stageIndex,exitFloor:0,
        onContact:pc=>contact(s,pc),onComplete:()=>I.complete(map,'mimic')});
    r.referenceSpeed=referenceSpeed;mounted.set(map,r);I.register(map,{rect:p.rect,doors:p.doors,kind:'mimic'});
    return r;
   }
   const door=p.candidate.door;
  const rewards=root.BMAdventureFunctionalRewardRuntime;
  const items=rewards?.replaces(s,'mimic')?[]:(root.BMAdventureRewardRuntime?.createPuzzleItems(s,'mimic',...layout.reward,p.level)??[s.gamer.criarPoder('heart',...layout.reward)]),item=items[0]??null;
  for(const reward of items)rewards?.mark(s,'mimic',reward,p);
   const r=R.mount(s,stage,room,layout,item,{stageIndex:s.stageIndex,deferReward:true,rewardItems:items,onContact:pc=>contact(s,pc),onComplete(rec){
   I.complete(map,'mimic');
   if(!item){rewards.complete(s,'mimic');return;}
   root.BMAdventureRewardRuntime?.complete(s,item);
   if(!rec.rewardReleased){rec.rewardReleased=true;for(const reward of items)if(!stage.sprites.includes(reward))stage.sprites.push(reward);s.incluirInimigos();}
  }});
  if(!item)rewards.presentation(s,'mimic',(ctx,draw)=>R.drawReward(r,ctx,draw));
  r.referenceSpeed=referenceSpeed;mounted.set(map,r);I.register(map,{rect:p.rect,door,outside:door.outside,kind:'mimic'});return r;
}
 function status(s){const r=record(s);return r?{...(r.path?{kind:'mimic-passage'}:{}),completed:r.completed,rewardReleased:!r.path&&(r.item?!!r.rewardReleased:!!root.BMAdventureFunctionalRewardRuntime?.status(s)?.released),referenceSpeed:r.referenceSpeed,game:r.game?.status()??null}:null;}
return Object.freeze({level,record,speed,mount,status});});
