/* BM_AION_TALK_V1 — what Aion and Lyra say to each other, when each dialogue may be told, and which one comes next. Pure data and functions.
 * The lines were written and approved by the user: do not reword, shorten or add any. Titles are for this file only, never shown.
 * auto: starts by itself and cannot be cancelled; the others are only ever drawn. when(f): the condition, over the facts below. needs: dialogues that Lyra must
 * have heard in this same partida. teaches: what Lyra knows afterwards, in this partida. milestone: told with it (AdventureAionMemory).
 * repeat: 'once' in the whole history; 'occurrence', while its milestone is pending; 'visits', again in another visit. weight: 1 if absent.
 * facts: {context, portals, told, visit, shown, pending} = AionRuntime.context, portals open to Lyra, ids of this partida, ids of this
 * visit, {id: times} of the whole history, ids of the pending milestones. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureAionDialogues=api;})(globalThis,function(){'use strict';
const LIMIT=3,NAME='aion-name';
const SPEAKERS=Object.freeze({L:Object.freeze({speaker:'Lyra',portrait:'lyra'}),A:Object.freeze({speaker:'Aion',portrait:'aion'})});
const pages=lines=>Object.freeze(lines.map(l=>Object.freeze({...SPEAKERS[l[0]],text:l.slice(3)})));
const always=()=>true;
const dialogue=(id,title,category,o,lines)=>Object.freeze({id,title,category,auto:false,when:always,needs:Object.freeze([]),teaches:null,milestone:null,repeat:'visits',...o,pages:pages(lines)});
const dialogues=Object.freeze([
 dialogue('D01','Um lugar entre caminhos','apresentação',{auto:true,repeat:'once',milestone:'first-encounter',teaches:NAME,when:f=>f.context.firstEver&&f.context.firstOfRun},[
  'L: Onde estou? Há pouco eu estava na fortaleza...',
  'A: Em um lugar onde poderá descansar de sua jornada.',
  'L: Foi você quem me trouxe até aqui?',
  'A: Sim.',
  'L: Quem é você?',
  'A: Pode me chamar de Aion.',
  'L: E o que deseja de mim?',
  'A: Nada, por enquanto. Considere este lugar um refúgio.',
  'L: Estou procurando meu pai. Não posso permanecer aqui por muito tempo.',
  'A: Não pretendo detê-la. Quando estiver pronta, os portais a conduzirão adiante.']),
 dialogue('D02','Uma velha conhecida','apresentação',{auto:true,repeat:'once',milestone:'reunion',when:f=>f.context.firstOfRun&&f.context.knownBefore},[
  'A: Bem-vinda de volta, Lyra.',
  'L: De volta? Como sabe meu nome?',
  'A: Você me disse. Em outra ocasião.',
  'L: Acho que está me confundindo com alguém.',
  'A: Não. Certamente não.',
  'L: Então... já nos conhecemos?',
  'A: Você ainda não.']),
 dialogue('D03','Uma apresentação desnecessária','reencontro',{teaches:NAME,when:f=>f.context.knownBefore&&!knows(f,NAME)},[
  'L: Você ainda não me disse seu nome.',
  'A: Aion.',
  'L: Prazer em conhecê-lo.',
  'A: O prazer continua sendo meu.',
  'L: Continua?',
  'A: Uma força de expressão.']),
 dialogue('D04','Familiaridade','reencontro',{when:f=>f.context.known.partidas>=3},[
  'L: Você fala comigo como se fôssemos velhos conhecidos.',
  'A: Isso a incomoda?',
  'L: Um pouco. Não sei praticamente nada sobre você.',
  'A: É curioso como duas pessoas podem compartilhar uma história e conhecê-la de maneiras tão diferentes.',
  'L: Você tem o hábito de nunca responder diretamente às perguntas?',
  'A: Essa foi bastante direta.']),
 dialogue('D05','A face sob o capuz','casual',{},[
  'L: Por que esconde o rosto?',
  'A: Presume que exista algo a ser escondido.',
  'L: Não existe?',
  'A: Isso faria alguma diferença?',
  'L: Seria mais fácil confiar em alguém cujo rosto eu pudesse ver.',
  'A: Rostos nem sempre revelam tanto quanto imaginamos.']),
 dialogue('D06','O preço da gentileza','casual',{},[
  'L: Por que está me ajudando?',
  'A: Preciso de uma razão?',
  'L: Geralmente, as pessoas esperam algo em troca.',
  'A: E o que imagina que eu poderia desejar?',
  'L: É justamente o que estou tentando descobrir.',
  'A: Então temos algo em comum. Ambos somos curiosos.']),
 dialogue('D07','O mundo lá fora','casual',{},[
  'L: Você nunca sai deste lugar?',
  'A: O que a faz pensar que não?',
  'L: Parece estar bastante confortável aqui.',
  'A: Passei tempo suficiente em outros lugares.',
  'L: Que lugares?',
  'A: Alguns dos quais já não resta muita coisa.']),
 dialogue('D08','Fora dos mapas','refúgio',{},[
  'L: Nunca vi um lugar como este. Onde estamos, exatamente?',
  'A: Em um lugar que não encontrará em seus mapas.',
  'L: Estamos sequer no mesmo mundo?',
  'A: Depende do que considera seu mundo.',
  'L: Isso não esclarece muita coisa.',
  'A: Mas espero que a vista compense.']),
 dialogue('D09','A lua imóvel','refúgio',{},[
  'L: Essa lua é enorme. Nunca a vi tão próxima.',
  'A: É uma companhia agradável.',
  'L: Ela nunca se move?',
  'A: Nunca tive motivos para pedir que se movesse.',
  'L: Você fala como se pudesse fazer isso.',
  'A: Falo muitas coisas, Lyra.']),
 dialogue('D10','O tempo do Refúgio','refúgio',{needs:Object.freeze(['D08'])},[
  'L: Se permanecer aqui por muito tempo, o que acontecerá lá fora?',
  'A: Nada com que precise se preocupar.',
  'L: O tempo passa de maneira diferente aqui?',
  'A: De certa forma.',
  'L: Quanto tempo posso ficar?',
  'A: O suficiente para tomar suas decisões. Não precisa ter pressa.']),
 dialogue('D11','O motivo da jornada','jornada',{},[
  'A: Está disposta a enfrentar tudo isso por seu pai?',
  'L: Ele faria o mesmo por mim.',
  'A: Não hesitou em responder.',
  'L: Não precisei pensar.',
  'A: Entendo.',
  'L: Você nunca teve alguém por quem faria o mesmo?',
  'A: Há muito tempo que não me fazem essa pergunta.']),
 dialogue('D12','A força necessária','reflexão',{},[
  'L: Preciso me tornar mais forte.',
  'A: Para encontrar seu pai?',
  'L: Para derrotar quem estiver no meu caminho.',
  'A: Então procure não confundir força com poder.',
  'L: Qual é a diferença?',
  'A: O poder lhe permite destruir aquilo que está em seu caminho. A força também lhe permite decidir o que merece ser preservado.']),
 dialogue('D13','Os caminhos possíveis','jornada',{when:f=>f.portals===2},[
  'L: Qual desses caminhos devo seguir?',
  'A: Aquele que escolher.',
  'L: Nenhum deles é melhor?',
  'A: Talvez. Mas não poderá descobrir o que teria acontecido em todos os caminhos que deixou de percorrer.',
  'L: Então devo simplesmente escolher?',
  'A: É o que fazemos durante toda a vida.']),
 dialogue('D14','O peso das lembranças','reflexão',{when:f=>f.context.knownBefore},[
  'A: Diga-me, Lyra. Se pudesse esquecer seus maiores sofrimentos, o faria?',
  'L: Não sei. Acho que eles fazem parte de quem sou.',
  'A: Mesmo que pudesse ser mais feliz sem essas lembranças?',
  'L: Talvez eu acabasse cometendo os mesmos erros.',
  'A: Sim... Talvez.']),
 dialogue('D15','O inevitável','reflexão',{},[
  'L: Você acredita em destino?',
  'A: Acredito que algumas coisas são mais difíceis de evitar do que outras.',
  'L: Então não acredita que nossas escolhas possam mudar o futuro?',
  'A: Pelo contrário. São elas que tornam o futuro interessante.',
  'L: Mesmo quando escolhemos errado?',
  'A: Especialmente quando escolhemos errado.'])
]);
// When nothing is left for this visit. Not dialogues: they are never recorded.
const farewells=Object.freeze(['A: Teremos outras oportunidades para conversar, Lyra.','A: Creio que já conversamos o suficiente por ora.','A: Sua jornada ainda a aguarda.'].map(l=>pages([l])));
const get=(id,list=dialogues)=>list.find(d=>d.id===id)??null;
// Lyra only knows what she heard in this partida, whatever Aion remembers of the others.
const knows=(f,what,list=dialogues)=>f.told.some(id=>get(id,list)?.teaches===what);
const shown=(f,d)=>Object.hasOwn(f.shown,d.id);
const eligible=(f,list=dialogues)=>f.context?list.filter(d=>!f.visit.includes(d.id)&&d.needs.every(id=>f.told.includes(id))&&(d.repeat!=='once'||!shown(f,d))&&(d.repeat!=='occurrence'||f.pending.includes(d.milestone))&&d.when(f)):[];
const automatic=(f,list)=>eligible(f,list).find(d=>d.auto)??null;
const voluntary=(f,list)=>eligible(f,list).filter(d=>!d.auto);
/* The next voluntary dialogue: what was never told comes first. random: a stream of its own, never one of the game. */
function draw(f,random,list){const all=voluntary(f,list),fresh=all.filter(d=>!shown(f,d)),pool=fresh.length?fresh:all;let at=random()*pool.reduce((n,d)=>n+(d.weight??1),0);return pool.find(d=>(at-=d.weight??1)<0)??pool.at(-1)??null;}
const farewell=random=>farewells[Math.floor(random()*farewells.length)];
return Object.freeze({LIMIT,dialogues,farewells,get,knows,automatic,voluntary,draw,farewell});});
