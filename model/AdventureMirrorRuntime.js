/* Adapter only: map-owned native optical runtime and a temporary native reward. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMirrorRuntime=api;})(globalThis,function(root){'use strict';
const mounted=new WeakMap();
function level(){const q=new URLSearchParams(root.location?.search||'');if(q.get('bmAdventurePuzzle')!=='mirrors')return null;const n=Number(q.get('bmAdventureMirrorLevel')??1);if(!Number.isInteger(n)||n<1||n>4)throw Error('bmAdventureMirrorLevel deve ser 1–4');return n;}
 function mount(s,p,C,SpriteClass,SceneClass,R=root.MirrorPuzzleRuntime){
  if(!p||p.status!=='planned'||p.mapId!==s._bmAdventure?.mapIndex)throw Error('Plano de Espelhos incompatível');
  if(mounted.has(s.map))return mounted.get(s.map);
  R.installDungeon(SceneClass,C,SpriteClass);
  const w=p.optical.worldLayout,rewards=root.BMAdventureFunctionalRewardRuntime;
  const replacement=rewards?.replaces(s,'mirrors');
   const options=replacement?{onComplete:scene=>rewards.noteCompletion(scene,'mirrors')}:undefined;
  const st=R.mountRegion(s,s.map,w,'adventure-mirrors',C,SpriteClass,options);
  if(!st)throw Error('Montagem optica recusada');
   if(replacement){
    const {x,y}=rewards.anchor(s,'mirrors');
    st.reward={x,y,stage:s.estagio,released:false,release:scene=>rewards.complete(scene,'mirrors')};
   }else{
    const [x,y]=w.rewardPixel,items=root.BMAdventureRewardRuntime?.createPuzzleItems(s,'mirrors',...w.reward,p.level)??[s.gamer.criarPoder('heart',...w.reward)],item=items[0];
   for(const reward of items){reward.x=x;reward.y=y;rewards?.mark(s,'mirrors',reward,p);}
    st.reward={tx:w.reward[0],ty:w.reward[1],x,y,sprite:item,items,stage:s.estagio,released:false};
  }
  mounted.set(s.map,st);return st;
 }
function status(s,R=root.MirrorPuzzleRuntime){return mounted.has(s?.map)?R.status(s,'adventure-mirrors'):null;}
return Object.freeze({level,mount,status});});
