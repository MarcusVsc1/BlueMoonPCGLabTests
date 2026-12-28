/* BM_AION_V1 — ?bmAionMemory=<scenario>: the memory of Aion on screen, over a profile of its own that nothing in the normal game reads.
 * A scenario replaces that profile when the page loads; 1 goes on with what it holds. Off, and doing nothing, without the parameter. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureAionMemory'):root.BMAdventureAionMemory,common?require('../model/AdventureAionDialogues'):root.BMAdventureAionDialogues);if(common)module.exports=api;else{root.BMAdventureAionDiagnostics=api;api.install(root.BMAdventureAionRuntime);}})(globalThis,function(root,M,D){'use strict';
const boss=(attack='smash')=>({type:'boss',id:'talos',attack}),meet=(run,index=1)=>({type:'encounter',run,index,phase:index}),lose=(run,cause,phase=2)=>({type:'defeat',run,phase,theme:null,cause}),win=(run,phase=5)=>({type:'victory',run,phase}),told=(...ids)=>ids.map(id=>({type:'dialogue',id})),asked=(...except)=>told(...D.dialogues.filter(d=>!d.auto&&!except.includes(d.id)).map(d=>d.id));
const scenarios=Object.freeze({
 vazio:{title:'Perfil sem encontros; ao entrar no Refúgio, primeiro encontro',events:[]},
 segundo:{title:'Segundo interlúdio da mesma Partida (o primeiro é simulado)',events:[],visits:1},
 reencontro:{title:'Reencontro em uma nova Partida, sem desfecho conhecido',events:[meet('A')]},
 derrota:{title:'Retorno após derrota para um ataque de Talos',events:[meet('A'),lose('A',boss())]},
 vitoria:{title:'Retorno após vitória',events:[meet('A'),win('A')]},
 vitorias:{title:'Três vitórias conhecidas',events:['A','B','C'].flatMap(r=>[meet(r),win(r)])},
 repetidas:{title:'Três derrotas para o mesmo chefe',events:[['A','smash'],['B','charge'],['C','smash']].flatMap(([r,a])=>[meet(r),lose(r,boss(a))])},
 ambiente:{title:'Derrota na lava',events:[meet('A'),lose('A',{type:'hazard',id:'lava'})]},
 desconhecida:{title:'Derrota de causa desconhecida',events:[meet('A'),lose('A',null)]},
 abandonada:{title:'Derrota conhecida, depois uma Partida abandonada após o encontro',events:[meet('A'),lose('A',boss()),meet('B')]},
 antes:{title:'Derrota conhecida, depois uma Partida encerrada antes de encontrar Aion (nada a registrar)',events:[meet('A'),lose('A',boss())]},
 // Dialogues. Each one supposes that the automatic ones were already told.
 terceiro:{title:'Segundo reencontro: D03 e D04 disponíveis, sem diálogo automático',events:[meet('A'),...told('D01'),meet('B'),...told('D02')]},
 lembrado:{title:'D08 contado só em uma Partida anterior: D10 continua bloqueado',events:[meet('A'),...told('D01','D08'),meet('B'),...told('D02')]},
 ineditos:{title:'Só D12 e D15 são inéditos: vêm primeiro',events:[meet('A'),...told('D01'),meet('B'),...told('D02'),...asked('D12','D15')]},
 repetidos:{title:'Nada inédito: os diálogos voluntários se repetem',events:[meet('A'),...told('D01'),meet('B'),...told('D02'),...asked()]}
});
const build=name=>scenarios[name].events.reduce(M.apply,M.empty());
const KIND={defeat:'Derrota',victory:'Vitória'},CATEGORY={enemy:'inimigo',elite:'inimigo elite',boss:'chefe',environment:'ambiente',trap:'armadilha',projectile:'projétil',status:'efeito',unknown:'causa desconhecida'};
function lines(R,s){const r=R.partida(s),p=R.profile(s),c=R.context(s),st=R.diagnostics.status(s);if(!r||!p)return ['Sem Partida do Modo Aventura.'];
 const f=root.BMAdventureAionTalk.facts(s),ids=l=>l.join(', ')||'—',yes=v=>v?'sim':'não',o=p.lastOutcome,d=p.lastDefeat,m=R.milestones(s),mark=v=>`${v.id} (${v.occurrence})`;
 return [`Partida ${r.id}`,`Elegível para a memória real: ${yes(r.eligible)}${r.reason?' · '+r.reason:''}`,`Fase ${r.phase} · visitas nesta Partida: ${r.visits} · desfecho: ${KIND[r.outcome]??'—'}`,'',
  `Partidas conhecidas: ${p.partidas}`,`Visitas: ${p.visits}`,`Vitórias conhecidas: ${p.victories}`,`Derrotas conhecidas: ${p.defeats}`,`Maior fase conhecida: ${p.furthestPhase||'—'}`,`Último desfecho: ${o?`${KIND[o.kind]}, fase ${o.phase}, Partida ${o.run}`:'—'}`,
  `Última derrota: ${d?[CATEGORY[d.category],d.source,d.variant,d.attack,d.effect].filter(Boolean).join(' · '):'—'}`,'',
  ...(c?[`Visita atual: interlúdio ${c.interlude}, após a fase ${c.completedPhase}`,`Primeiro encontro: ${yes(c.firstEver)} · primeiro da Partida: ${yes(c.firstOfRun)}`,`Reencontro: ${yes(c.knownBefore)} · primeiro retorno: ${yes(c.firstReturn)}${c.after?' após '+KIND[c.after].toLowerCase():''}`]:['Sem Aion por perto, ou Lyra ainda surgindo.']),'',
  `Conversas nesta visita: ${f.talks} de ${D.LIMIT} · contadas: ${ids(f.visit)}`,`Contadas nesta Partida: ${ids(f.told)}`,`Lyra sabe o nome de Aion: ${yes(D.knows(f,'aion-name'))}`,`Disponíveis para o sorteio: ${ids(D.voluntary(f).map(d=>d.id+(f.shown[d.id]?'':'*')))} (* inédito)`,'',
  `Marcos disponíveis: ${m.filter(v=>v.pending).map(mark).join(', ')||'—'}`,`Marcos consumidos: ${Object.entries(p.consumed).map(([id,n])=>`${id} (${n})`).join(', ')||'—'}`,'',
  `Armazenamento: ${st.state} · ${st.bytes} bytes · ${st.reads} leituras · ${st.writes} gravações`];}
/* Buttons only for what the game cannot reach yet. Each acts on the isolated profile. */
const actions=[['Visita',(R,s)=>R.diagnostics.visit(s)],
 // Leaves one dialogue for this visit, to see what happens when they run out before the limit.
 ['Deixar uma conversa',(R,s)=>R.diagnostics.exhaust(s,D.voluntary(root.BMAdventureAionTalk.facts(s)).slice(1).map(d=>d.id))],['Vitória da Partida',(R,s)=>R.victory(s)],
 ['Derrota para Talos',(R,s)=>{if(R.partida(s)?.store==='diagnostic'&&s.pc.vidas>0&&!root.BMAdventureMode.transitionActive(s)&&!s.paused)root.BMAdventureCombat.projectile(s,{_bmAdventureDamage:1e6,_bmDamageSource:root.BMAdventureBossCatalog.damageSource(root.BMAdventureBossCatalog.get('talos'),'smash')});}],
 ['Consumir marcos',(R,s)=>{for(const m of R.milestones(s)??[])if(m.pending)R.consume(s,m.id);}]];
function install(R){const name=new URLSearchParams(root.location?.search||'').get(R.diagnostics.PARAM);if(name===null||R.diagnostics.eligibility().store!=='diagnostic')return false;
 const chosen=Object.hasOwn(scenarios,name)?scenarios[name]:null;let prelude=chosen?.visits??0,scene=null,text=null;if(chosen)R.diagnostics.store.replace(build(name));
 const refresh=()=>{if(text)text.textContent=lines(R,scene).join('\n');};
 R.diagnostics.watch((s,what)=>{scene=s;if(what==='begin')while(prelude>0){prelude--;R.diagnostics.visit(s);}refresh();});
 const d=root.document;if(!d)return true;
 const mount=()=>{const box=d.createElement('details'),head=d.createElement('summary');box.open=true;box.style.cssText='position:fixed;top:8px;right:8px;z-index:9;width:340px;max-height:96vh;overflow:auto;padding:8px;background:#17151cee;color:#e4ddce;border:1px solid #9e8969;font:12px/1.4 monospace';
 head.textContent='Memória de Aion · diagnóstico (perfil isolado)';text=d.createElement('pre');text.style.cssText='white-space:pre-wrap;margin:6px 0;font:inherit';const title=d.createElement('div');title.textContent=chosen?`Cenário: ${chosen.title}`:name==='1'?'Continua o perfil de diagnóstico':`Cenário inexistente: ${name}. Use ${Object.keys(scenarios).join(', ')} ou 1.`;for(const e of [head,title,text])box.appendChild(e);
 const button=(label,run)=>{const b=d.createElement('button');b.textContent=label;b.style.cssText='margin:2px;font:inherit';b.onclick=()=>{b.blur();if(scene||label==='Limpar diagnóstico')run(R,scene);refresh();};box.appendChild(b);};
 const note=d.createElement('div');note.textContent='Simular:';box.appendChild(note);for(const [label,run] of actions)button(label,run);button('Limpar diagnóstico',()=>R.diagnostics.store.replace(M.empty()));
 const pick=d.createElement('div');pick.textContent='Ouvir um diálogo, no Refúgio com Aion (não conta no limite):';box.appendChild(pick);for(const v of D.dialogues)button(v.id,()=>root.BMAdventureAionTalk.direct(scene,v.id));d.body.appendChild(box);refresh();};
 if(d.body)mount();else d.addEventListener?.('DOMContentLoaded',mount);return true;}
return Object.freeze({scenarios,build,lines,install});});
