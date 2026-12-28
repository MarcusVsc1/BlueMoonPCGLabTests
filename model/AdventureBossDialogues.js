/* BM_BOSS_V1 — what each boss and Lyra say. Text only, in the format of the prologue: portrait 'lyra' stands on the left, any other
 * on the right, none is allowed. intro: before the fight; final: at the defeat. null: the scene goes on without a conversation.
 * The lines of Talos were written and approved by the user: do not reword them. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossDialogues=api;})(globalThis,function(){'use strict';
const page=(text,speaker=null,portrait=null,highlights={})=>Object.freeze({text,highlights:Object.freeze(highlights),...(speaker?{speaker}:{}),...(portrait?{portrait}:{})});
const lyra=text=>page(text,'Lyra','lyra'),talos=text=>page(text,'Talos','boss');
const dialogues=Object.freeze({talos:Object.freeze({
 intro:Object.freeze([
  talos('Nenhum intruso tem permissão para atravessar estes portões.'),
  lyra('Não vim tomar esta fortaleza. Estou procurando meu pai.'),
  talos('A ordem de minha senhora é absoluta. Ninguém passará.'),
  lyra('Então não me deixa outra escolha.')]),
 final:Object.freeze([
  talos('A ordem... finalmente silenciou...'),
  lyra('Era ela quem estava controlando você?'),
  talos('A Bruxa... Prossiga, jovem guerreira. Mas tenha cuidado. Seu poder vai muito além destas muralhas.')])})});
return Object.freeze({page,get:id=>Object.hasOwn(dialogues,id)?dialogues[id]:null});});
