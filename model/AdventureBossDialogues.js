/* BM_BOSS_V1 — what each boss and Lyra say. Text only, in the format of the prologue: portrait 'lyra' stands on the left, any other
 * on the right, none is allowed. intro: before the fight; final: at the defeat. null: the scene goes on without a conversation.
 * The lines of Talos and Vesper were written and approved by the user: do not reword them. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossDialogues=api;})(globalThis,function(){'use strict';
const page=(text,speaker=null,portrait=null,highlights={})=>Object.freeze({text,highlights:Object.freeze(highlights),...(speaker?{speaker}:{}),...(portrait?{portrait}:{})});
const lyra=text=>page(text,'Lyra','lyra'),talos=text=>page(text,'Talos','boss'),vesper=text=>page(text,'Vesper','boss');
const dialogues=Object.freeze({talos:Object.freeze({
 intro:Object.freeze([
  talos('Nenhum intruso tem permissão para atravessar estes portões.'),
  lyra('Não vim tomar esta fortaleza. Estou procurando meu pai.'),
  talos('A ordem de minha senhora é absoluta. Ninguém passará.'),
  lyra('Então não me deixa outra escolha.')]),
 final:Object.freeze([
  talos('A ordem... finalmente silenciou...'),
  lyra('Era ela quem estava controlando você?'),
  talos('A Bruxa... Prossiga, jovem guerreira. Mas tenha cuidado. Seu poder vai muito além destas muralhas.')])}),
 vesper:Object.freeze({
 intro:Object.freeze([
  vesper('Ora, ora... O que temos aqui?'),
  lyra('Mais um dos servos daquela bruxa?'),
  vesper('Servo? Que palavra desagradável, minha querida.'),
  lyra('Então saia do meu caminho.'),
  vesper('E por que eu faria isso? Faz tanto tempo que não encontro um brinquedo novo...'),
  lyra('Não estou aqui para brincar.'),
  vesper('Keh, heh, heh... É justamente por isso que será tão divertido!')]),
 final:Object.freeze([
  vesper('Keh... heh... heh...'),
  lyra('Acabou.'),
  vesper('Ora, ora... Parece que, desta vez... fui eu o brinquedo...')])})});
return Object.freeze({page,get:id=>Object.hasOwn(dialogues,id)?dialogues[id]:null});});
