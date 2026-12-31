/* BM_BOSS_V1 — what each boss and Lyra say. Text only, in the format of the prologue: portrait 'lyra' stands on the left, any other
 * on the right, none is allowed. intro: before the fight; final: at the defeat; any other name: in the middle of the fight, when the boss asks. reply: before the fight too, after the boss has answered the intro with his body.
 * null: the scene goes on without a conversation. asides: short lines during the fight, that stop nothing (AdventureAsides), by moment or by moment and variant.
 * The common Behemoth does not speak, on purpose: a future boss of his kind will.
 * The lines of Talos, Vesper, Balthor and Behemoth were written and approved by the user: do not reword them. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossDialogues=api;})(globalThis,function(){'use strict';
const page=(text,speaker=null,portrait=null,highlights={})=>Object.freeze({text,highlights:Object.freeze(highlights),...(speaker?{speaker}:{}),...(portrait?{portrait}:{})});
const lyra=text=>page(text,'Lyra','lyra'),talos=text=>page(text,'Talos','boss'),vesper=text=>page(text,'Vesper','boss'),balthor=text=>page(text,'Balthor','boss');
// Seconds of silence before the line is written; the confirm button skips them as it skips the writing.
const after=(wait,p)=>Object.freeze({...p,wait});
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
  vesper('Ora, ora... Parece que, desta vez... fui eu o brinquedo...')])}),
 balthor:Object.freeze({
 intro:Object.freeze([
  balthor('Hmmm... Mais cinco séculos...'),
  lyra('Um dragão?!'),
  balthor('...'),
  balthor('Você faz alguma ideia de quanto tempo levei para pegar no sono?'),
  lyra('Foi o portão! Eu nem encostei nele!'),
  balthor('E quem passou por ele?'),
  lyra('...'),
  balthor('AAARGH! EU SÓ QUERIA DORMIR!'),
  balthor('Vou acabar com você e voltar para a minha soneca!')]),
 yawn:Object.freeze([
  balthor('Que criatura insistente...'),
  balthor('Pois muito bem. Já que não pretende me deixar dormir...'),
  balthor('Acho que vou ter de acordar.')]),
 final:Object.freeze([
  balthor('Hã... Nada mal, pequenina...'),
  lyra('Vai me deixar passar agora?'),
  balthor('Faça o que quiser...'),
  balthor('Só tenho um último pedido.'),
  lyra('Qual?'),
  balthor('Feche a porta devagar.'),
  after(.9,lyra('...'))])}),
 behemoth:Object.freeze({
 intro:Object.freeze([lyra('Nossa... Você é enorme!')]),
 reply:Object.freeze([lyra('E aparentemente não está muito feliz em me ver...')]),
 final:Object.freeze([
  lyra('Ufa... Finalmente!'),
  after(1.2,lyra('Espero que não existam outros maiores que esse...'))]),
 asides:Object.freeze({
  furia:lyra('Acho que deixei ele bravo...'),
  especial:Object.freeze({
   fortaleza:lyra('Espera... Aquilo são CANHÕES?!'),
   cavernas:lyra('Esses cristais estão brilhando... Isso não é bom.'),
   ruinas:lyra('De onde estão saindo todas essas plantas?!'),
   santuario:lyra('Que luz é essa...?'),
   vulcao:lyra('Ah, ótimo. Um vulcão com patas!'),
   neve:lyra('Brrr... Já estava frio o suficiente!')}),
  permanente:lyra('Ele não vai parar dessa vez, vai?')})})});
const get=id=>Object.hasOwn(dialogues,id)?dialogues[id]:null;
// The short line of a boss for a moment of the fight; null when there is none.
const aside=(boss,id)=>{const p=get(boss?.dialogue)?.asides?.[id];return p?.text?p:p?.[boss.variant]??null;};
return Object.freeze({page,get,aside});});
