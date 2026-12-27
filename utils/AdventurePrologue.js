'use strict';
// BM_INTRO_V1 — só conteúdo: a história original de Lyra. Outras narrativas podem usar o mesmo formato.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePrologue=api;})(globalThis,function(){
const page=(text,highlights,extra)=>Object.freeze({text,highlights:Object.freeze(highlights||{}),...extra});
return Object.freeze([
    page('Na noite em que a Lua Azul iluminou os céus, um reino outrora pacífico foi atacado pelas forças malignas de uma poderosa Bruxa.',{'Lua Azul':'blue','Bruxa':'gold'}),
    page('As muralhas sucumbiram, os cavaleiros tombaram e o rei foi levado para o castelo da Bruxa.'),
    page('Sua filha, a jovem princesa Lyra, assistiu impotente à destruição de seu lar.',{'Lyra':'gold'}),
    page('Embora fosse de sangue real, Lyra era uma garota comum. Jamais empunhara uma espada ou conjurara um feitiço.'),
    page('Ainda assim, estava disposta a enfrentar qualquer perigo para salvar seu pai.'),
    page('Foi então que um antigo pingente que carregava junto ao peito começou a brilhar.',{'pingente':'gold'}),
    page('Segundo as lendas, aquele artefato era capaz de conceder poder ilimitado ao seu portador.',{'poder ilimitado':'blue'}),
    page('Movido pela determinação da jovem, o pingente despertou, concedendo-lhe a força e os poderes que jamais imaginara possuir.'),
    page('Agora, diante dos portões do castelo da Bruxa, Lyra estava prestes a iniciar sua aventura.'),
    page('— Espere por mim, pai. Eu vou te trazer de volta.',{},{speaker:'Lyra',portrait:'portrait'}),
]);
});
