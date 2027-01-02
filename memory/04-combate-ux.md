# Combate, progressão, interface e áudio

## Decisões
- Aventura sem dash; Defesa apenas física. Atributos HP, Mana, Ataque, Destreza, Velocidade, Defesa; variância de dano ±15%. Equipamentos Tronco, Botas, Bracelete, Espada.
- Habilidades: oferta de três, níveis 1–3, aquisição e evolução pelo seletor existente. O grafo de proximidade e o balanceamento de afinidades ficam para etapa futura. XP por inimigos (**"e puzzles de raciocínio" superado**: puzzles não concedem XP, ver 15G.1). Evitar escolhas simultâneas excessivas. Distribuição em puzzles: ver 03.
- Ultimate desbloqueado após primeira partida; escolha de 1 entre 3 no início; carga por inimigos (exceto summons), não por tempo (**"e puzzles" superado pela 15G.2**: puzzles não carregam). Barra vertical à esquerda do portrait transparente. Não resetar entre mapas da mesma fase; encerrar e esvaziar ao finalizar fase se habilidade baseada na barra estiver ativa. Sem contador redundante.
- VM: inimigos não ocupam mesma posição de Lyra; distância mínima baseada em hitbox/hurtbox nos dois modos.
- Elites: Caveira, Necromante, Escudeiro, Ogro, Diabinho; política 2× HP do comum. Necromante reanima caveiras do encontro; summons sem XP/drop; caveiras caem como cadáver; redução de dano com duas caveiras aumentada (VM). Caveiras cadáver usam bones.wav; ajuste de tempo de reanimação +1,5 s solicitado, confirmar valor atual. P: escudeiro imunidade mágica/reflexão futura; diabinho não parar após investida e verificar bug parado sem dano. Fogo-fátuo retirado.

## UX
- Inventário persistente, bota fixa, roleta de consumíveis, personagem/equipamentos separados, ícones transparentes, feedback verde, limpar ao sair. Mapa mostra visitados e ligação chefe se descoberta. H: item mapa a partir de 16 salas; bug ligação 5→6 corrigido.
- Teclado T/Y roleta; joystick PS L1/R1 itens, triângulo mapa, X confirmar/espada, O cancelar. Conferir remapeamento físico. Game over: reiniciar mesma seed ou voltar. “Concluído” → “Teleporte”.
- Menu cursor.ogg/decision.ogg; BGM reduzido; game over pausa BGM e toca música própria com transição suave. Ultimate time.ogg. Erupção segunda animação validada.
- H: migração Web Audio API e conversão MP3→OGG com metadados de loop solicitadas e atualização relatada; tema2.ogg removido. Conferir arquivos e pontos de loop antes de editar.

## Provocação por dano — 15D.1 (24/12/2026)
- DD: na Aventura, inimigo que recebe dano de Lyra é provocado na hora, a qualquer distância, pelo aggro nativo (`provocou`); só o atingido; aggro espontâneo (8 tiles) e desengajamento (20) inalterados. Tradicional intocado.
- Implementação: `applyEnemyDamage` (qualquer dano de Lyra, inclusive queimadura e Ultimate). Provocado além de 20 tiles persegue até entrar nesse alcance pela primeira vez; depois vale a regra nativa. Necromante já age sem depender de distância na Aventura.
- CA: `damage-aggro.test.js` (bola de fogo real, tipos da fábrica e um inimigo do mapa). P: validação manual (seed 4, primeiro mapa; 02/histórico).

## 15D.2 — chegada segura e primeira visita (24/12/2026)
- DD: no primeiro mapa de combate após a antessala, Lyra começa fora do aggro espontâneo de todos os inimigos; a chegada muda antes de reduzir o orçamento. Nos demais mapas, na primeira visita, 50% só no deslocamento dos inimigos até a primeira intenção de movimento ou ação ofensiva; não volta; revisita normal. Sem tempo, invulnerabilidade ou atraso de percepção. Só Aventura.
- Implementação: `planSafeArrival` (AdventureContentPlacement), usado pelo planejador só no nó de entrada (Sync e Worker); `placement.arrival` é a chegada; regra de aggro em `AdventureEnemyCatalog`; `run.firstVisitSlow` na troca de mapa; fator aplicado só ao passo de movimento. Investida do diabinho fica em velocidade nativa (leitura do agente: é ataque; não confirmada).
- CA: `safe-arrival.test.js`; amostra de 49 mapas (dificuldades 1/3/5): orçamento integral em todos, 8 chegadas movidas, 0 reduções (contingência só em sala sintética). Sync=Worker nas seeds 2, 4, 5. P: validação manual.

## Decisões finais 15D.2 e correção 15D.3 (24/12/2026)
- M (usuário): 15D.2 validada em runtime e aprovada; sem 15D.2.1.
- DD: necromante segue elegível no primeiro mapa de combate; invocar caveiras a qualquer distância é aceito, pois as caveiras respeitam o aggro.
- DD: investida do diabinho fica em velocidade normal (ação ofensiva).
- 15D.3: `ShieldEnemy` andava em linha reta e ficava fora da navegação BFS, travando em quinas. `BMAdventureEnemyNavigation.detour` dá o ponto do campo BFS só quando a reta está bloqueada (Aventura; Tradicional inalterado). A lentidão da 15D.2 agora reduz só o andar do escudeiro, não os temporizadores de giro.
- CA: `shield-navigation.test.js` (seeds 16 e 8, variante elite inclusa). P: validação manual (seed 16).

## Sprites de tesouro — 15E.1 (24/12/2026)
- DD: equipamentos usam um sprite por slot (`espada`, `tronco`, `botas`, `bracelete`) e habilidades usam `grimorio` (assets, 24×24, aura na imagem; sem aura ou partículas por código). Flutuação igual à da bota antilava do Tradicional, só visual, a partir do fim do deslizamento. Menus, outros itens e Tradicional inalterados.
- Implementação: `bmDesenharTesouro`/`bmFloatOffset` (DrawingUtils), usados por `drawOffer` e `drawMarker`; rótulo de texto mantido; `BMAdventureChest.view` marca `still` enquanto a recompensa desliza.
- CA: `treasure-sprites.test.js`. P: validação manual.

## Refinamentos 15E.1 (24/12/2026)
- DD: sem texto sob os sprites de tesouro. (A decisão de usar o sprite `gear` do Tradicional na bota antilava da Aventura foi revogada na 15E.1.3, abaixo.)
- CA: `treasure-sprites.test.js`, `boots-availability.test.js`. P: validação manual; 15E.1 não aprovada.

## Padronização por categoria e baús centralizados — 15E.1.3 (24/12/2026)
- DD (usuário): o sprite do tesouro representa a **categoria física**, não propriedades, atributos ou funções especiais. Toda bota, inclusive a antilava, usa `botas.png` no cenário; futuros equipamentos funcionais reutilizam os cinco sprites genéricos. HUD, menus e Tradicional inalterados.
- DD: baú centralizado nos dois eixos sobre a posição do gerador (substitui a base apoiada no fundo do tile da 15C.1); escala 70%, hitbox/colisão e profundidade pela base visual da arte.
- CA: `chest.test.js`, `treasure-sprites.test.js`. P: validação manual (seed 9, mapa 6).

## Escala dos tesouros — 15E.1.4 (24/12/2026)
- M (usuário): os sprites da 15E.1.3 estavam pequenos. DD: escala visual 1,5× (36 px) nos cinco sprites, parâmetro único `BM_TREASURE_SCALE` (DrawingUtils), centrada na âncora; só visual. CA: `treasure-sprites.test.js`. P: validação manual (seed 9 mapa 6; seed 1 demo).

## Dinheiro da Aventura — 15E.2A (24/12/2026)
- DD implementada: saldo único inteiro por partida (`run.money`), zerado em nova partida; cobre 1, prata 5, ouro 10, platina 50; fora de inventário, slots, roleta e baús.
- Implementação: `model/AdventureMoney.js` (`balance/credit/debit/decompose/drop`; parâmetros em `config`, cores em `denominations`). Moedas por mapa, coleta por proximidade (40 px) com atração de 0,18 s; arte `assets/coin.png` (8 frames de 32 px), variantes em cache; ícone no painel de recursos do HUD.
- Demonstração opt-in: `?bmAdventureMoney=demo` (87 moedas-valor no primeiro mapa da dungeon, uma vez por partida).
- CA: `tests/adventure/money.test.js`; Edge headless (seed 9, Sync/Worker com mesma geometria e portais). P: validação manual.
- **Não implementado (etapas futuras, sem autorização):** drops de inimigos/corações/poções, remoção dos corações de Mana, recompensas de puzzles/tesouros, lojas/NPCs/preços (15E.2B em diante).

## Qualidade visual e sonora das moedas — 15E.2A.1 (24/12/2026)
- M (usuário): 15E.2A validada manualmente; moedas sem definição.
- Causa: frames 32×32 desenhados em 16×16 (vizinho mais próximo descarta 3 de 4 pixels); rampa cromática clareava os tons. Agora escala 1 (32 px, mundo e HUD) e cor proporcional ao tom principal.
- Som `assets/coin.ogg` só na coleta, um por vez (grupo não empilha nem reinicia).
- CA focalizada e Edge headless. P: validação manual da 15E.2A.1. Observação: com 32 px e a dispersão inalterada, moedas de um grupo se sobrepõem.

## Arte definitiva das moedas — 15E.2A.2 (24/12/2026)
- M (usuário): `assets/coin.png` substituído por 8 frames 16×16 (128×16). Vigente, substitui os 32 px da 15E.2A.1: moedas 16×16 1:1 e ícone do HUD no tamanho/posição da 15E.2A; cores e som mantidos.
- Ao trocar um PNG, versionar a URL em `AssetsInitializer` (`?bmCoin=16`): o cache do navegador servia a folha antiga. CA focalizada e Edge headless. P: validação manual.

## Economia dos combates — 15E.2B (24/12/2026)
- M (usuário): 15E.2A e refinamentos visuais/sonoros validados manualmente.
- DD: drop exclusivo por morte definitiva. Comum: coração de HP (18%; variante comum 28%), dinheiro 40%, resto nada; sem coração de Mana. Elite (**substituído na 15K.4A.2**): dinheiro 80%, Poção de HP 10%, Poção de Mana 10%. Valores F1 comum 1–3, elite 5–10; limites × 1,25^(F−1) arredondados; chances não escalam.
- Implementação: `AdventureMoney.economy` + `lootKind/queueLoot` em `AdventureCombat` (mesmo fluxo de loot, semente própria). Summons e guardas de puzzle continuam sem drop. Substitui a chance de coração azul de inimigo (a recompensa de mapa/puzzle não mudou).
- CA: `combat-economy.test.js`; Edge headless seed 3 (Worker). P: validação manual.

## Dinheiro de puzzles e tesouros — 15E.2C (24/12/2026)
- M (usuário): 15E.2B validada manualmente (seed 3).
- DD (usuário): "tesouro" = coração opcional de sala; 30% viram baú cinza monetário (sempre guardado, 15–25 na F1); os 70% mantêm HP/Mana. Intervalo livre (10–20) só configurado. Puzzles de canto: 30% das recompensas materiais não obrigatórias, N1–N2 20–30, N3–N4 30–50; × 1,25^(F−1). Valor definido no plano, independente dos inimigos.
- Implementação: seleção em `AdventureRewardRuntime` (chaves de hash próprias; planejador/Worker intocados); coletável `AdventureMoney.pickup` segue baú/resolução/visibilidade e vira moedas quando disponível; a primeira moeda coletada conclui o puzzle. Habilidades, funcionais, equipamentos, passagens e combate inalterados.
- Observação: nível natural de puzzle é 1, então em partida normal só ocorre o intervalo simples.
- CA: `reward-money.test.js` (seeds 1, 10, 31, 2); Sync/Worker iguais no Edge (seeds 1, 2, 10). P: validação manual.

## Auditoria de atributos — 15E.3A (24/12/2026, somente leitura)
- M (usuário): 15E.2C validada manualmente.
- Nível 1 efetivo (base + itens iniciais): HP 105, ataque 29 (24+5), mágico 23 (18+5), defesa 15 (12+3), mana 50, velocidade 110 (105+5), Destreza 120 (110+10), recarga 5.
- Por nível: HP +5, ataque/mágico/defesa +1, e 3 pontos (HP +5, ataques +1, Defesa +1; foi +3 só na 15K.7.1). Defesa inicial 5 e K = 100/3 para Lyra desde a 15K.7.1C (ver a seção própria). Mana, velocidade, Destreza e recarga não crescem por nível; a Mana cresce por ponto em Ataque mágico desde a 15K.7.4E.1B.
- Dano = base × U[0,85;1,15] / (1+defesa/100), arredondado, mín. 1. Espada: 0,5/(Destreza/100) s; imunidade do inimigo 0,3 s satura Destreza em ~167. Magia: 2,5 s × (1−recarga), custo 5.
- Atenção para o catálogo: `AdventureEquipment` supõe os quatro slots preenchidos (`project`/`compare` falham com slot vazio); com ataque baixo de espada, 15% some no arredondamento.
- Lacunas: (XP/energia de puzzle: fechada na 15G.2) só a fase 1 é gerada; jogo pelo menu = D1 sem elites; `percentBonuses` sem uso.

## Catálogo básico — 15E.3C (24/12/2026)
- Implementado em `model/AdventureEquipment.js`: 24 comuns/incomuns (`catalog`, `get(id,nivel)`), valores +0..+3 escritos (desde a 15K.6, 100/125/150/175%, antes 100/115/130/145%; inteiros arredondados, percentuais mantêm decimais), `rarities` (cinco). Base natural nova em `AdventureAttributeMath`. Lyra começa só com `sword-iron`; `snapshot` devolve apenas slots ocupados. Os valores de nível 1 da auditoria acima estão superados.
- Teste: `bmAdventureEquipment=id[.nivel],…` (até 6) ou `=demo` (ofertas antigas + `boots-wind`). Sem distribuição, aquisição de nível ou efeitos.
- Referência de velocidade: 100% = 135 px/s, o `standardSpd` usado pelos planos/certificados. CA: `equipment-catalog.test.js`. P: validação manual.

## Sprites de equipamento no menu — 15E.3C.1 (24/12/2026)
- M (usuário): 15E.3C validada em runtime (atributos iniciais, slots vazios, aquisição, comparação e substituição aprovados).
- Menu de personagem e comparação usam os PNGs de categoria do mapa (24 px em 2×, sem suavização); slot vazio = caixa apagada com "—" e o texto "Slot vazio". Escala no mapa inalterada. A ilustração grande da espada ao lado de Lyra permanece. CA: testes de equipamento e Edge headless. P: validação manual.

## Planejamento de equipamentos F1 — 15E.4A (24/12/2026)
- DD (usuário): F1 pretende 1 equipamento, +20% de chance de um extra; comum 75% / incomum 25%, +0; funcionais dividem o orçamento e têm prioridade; fontes só puzzles de canto; substitui a recompensa material; sem puzzles artificiais. Sem regras de F2+.
- Implementação: `AdventureRewardRuntime.planEquipment/equipmentPlan` (mesmo pacote publicado; entrega inalterada). Escolhas do agente: funcionais contados = bota antilava e recompensa de lava; fonte que recebeu habilidade (inclusive natural) ou vínculo funcional não é usada; peso do slot 1/(1+ofertas); item uniforme no slot+raridade.
- CA: `equipment-plan.test.js`. 299 fases padrão: ≥1 equipamento em 37% (sem equipamento funcional, 78% ficam sem nenhum; 245 das 299 têm um só puzzle de canto livre de vínculo, usado pela habilidade mínima); D3 tático: 87% (119). Sync=Worker no Edge.
- P (decisão do usuário): cumprir o mínimo no padrão. 15E.4B: materializar; decidir Espada de ferro +0 ofertada (igual à inicial, ~8%) e item repetido (`taken` por id).

## Disponibilidade de fontes na F1 — 15E.4A.1 (24/12/2026, só auditoria)
- DD (usuário), para a integração futura: Espada de ferro +0 não é oferecida na F1; repetidos permitidos; sem filtro pelo equipamento atual. Ainda não implementado.
- Gargalo: orçamento de 2 puzzles (3 só na dificuldade >=3, `AdventurePhases` naturalBudget). Espaço não limita (5–7 mapas, 3,1 sem puzzle fora a entrada, zero recusas). 188/299 fases sem equipamento: 84 com o 2º puzzle vinculado (chave/alavanca/bota), 79 com o 2º sendo passagem, 25 com vaga gasta por obstáculo.
- Medido (cópias temporárias, seeds 1–300): só forçar canto 57% (elimina passagens); orçamento 3 = 88%, mas lava 57->96 fases; 3ª vaga oculta da seleção funcional 90–92%, lava ainda 74–78 (o fallback de obstáculos vê a vaga).
- PROPOSTA, não aprovada: 1 puzzle de canto extra anexado depois do planejamento de obstáculos. Estimativa (não medida): ~97–100%; lava/porta/alavanca iguais. Exige ajustar contrato/validação do pacote e Worker.

## Puzzle de canto adicional na F1 — 15E.4A.2 (24/12/2026)
- DD (usuário, aprovado): um puzzle de canto extra na F1, depois de lava/porta/alavanca, sem retroalimentar obstáculos; recusa aceita; Espada de ferro +0 fora das ofertas.
- Implementação: `AdventurePhasePuzzles.appendCorner` (só `jointMode` functional) -> `pkg.extraPuzzle` {entry, replaced}; `PlanningProtocol` valida o pacote original e depois o mapa substituído; `PhaseTopology.obstacleMaps`. `puzzleIndex` inclui o extra. Recusa se quebrar o deployment de variantes já fixado (não ocorreu na amostra).
- Já vale em runtime: o puzzle extra é jogável e dá recompensa nativa (habilidade, poção, coração, dinheiro); equipamento só na 15E.4B.
- CA (300 seeds, pareado): lava/porta/alavanca, puzzles originais, inimigos e demais mapas idênticos. Padrão: >=1 equipamento 37%->92%; extra em 254/299. D3 tático: 88%->94%; extra só em 113/298 (falta mapa opcional livre). Habilidade adicional: 0->30 fases (padrão), 20->56 (D3). Sync=Worker no Edge (8 casos). Suíte: 148 arquivos, mesmas 23 falhas antes e depois.
- P: validação manual; 15E.4B materializar equipamentos.

## Circulação de inimigos nas barreiras — 15E.4A.3 (24/12/2026)
- DD (usuário): nas barreiras (canto e passagem) os inimigos circulam e perseguem Lyra dentro da área; só paredes e barreiras fechadas bloqueiam. Substitui o isolamento N1 de 23/12. Lyra combate normalmente ali (dá e recebe dano, Ultimate). Sokoban, labirinto, mímico e disparadores inalterados. Tradicional nunca teve a restrição.
- Implementação: `AdventureBarrierRuntime` não registra `PuzzleCombatIsolation`; `BarrierPuzzleCombat.install` em todo nível; invocação de necromante e remontagem de esqueleto recusam célula com colisão.
- P: validação manual.

## Entrega dos equipamentos nos puzzles — 15E.4B (24/12/2026)
- DD (usuário): o equipamento planejado da F1 é a única recompensa material do puzzle, sempre +0; apresentação nativa de cada puzzle (baú vermelho em barreiras/espinhos/disparadores; após resolver em sokoban/espelhos/mímico; sem baú no labirinto). 15E.4A.3 validada manualmente.
- Implementação: `createPuzzleItems` cria o item (`props.equipmentRewardId`); `AdventureEquipment.nearby` abre a comparação nativa (uma oferta por item; aceitar usa `bmConsumeImmediatePower`; recusar deixa no chão). Ledger: categoria `equipment`, tipo = id do catálogo.
- CA: `equipment-delivery.test.js` (7 tipos, recusa, revisita, itens iguais dirigido, nova partida; D3 seeds 10/22); Edge com Worker (seeds 8 e 26). P: validação manual.

## Conclusão independente da aquisição — 15E.4B.1 (24/12/2026)
- DD (usuário): equipar nunca é condição para concluir puzzle. Causa: barreiras, espinhos, disparadores e labirinto concluíam só no consumo do item.
- Implementação: `Scene.checaColisao` chama `bmCompletePuzzlePickup` quando Lyra alcança o equipamento (mesmo contato do coração nativo); equipar depois não conclui de novo. Sokoban, espelhos e mímico já concluíam na resolução.
- CA: `equipment-delivery.test.js`; Edge/Worker seed 9 (recusar, sair, revisitar, equipar depois). P: validação manual.

## Resolvíveis × perigos permanentes — 15E.4B.2 (24/12/2026)
- DD (usuário): barreiras de canto concluem ao **abrir o baú vermelho**, com qualquer conteúdo, sem exigir contato ou coleta (substitui o contato da 4B.1 nas barreiras).
- Resolvíveis (têm estado físico): barreiras (baú), Sokoban, espelhos, mímico (resolução), labirinto (nativo), passagens (condições próprias).
- Perigos permanentes (espinhos, disparadores de canto): sem resolução física; abrir o baú não altera nada. O histórico só registra a obtenção ao alcançar/coletar a recompensa.
- Implementação: `AdventureChest.update` → `AdventureBarrierRuntime.solve`. CA: `equipment-delivery.test.js`; Edge Sync e Worker (seed 9). P: validação manual.
- DD (usuário): com alavanca de dreno de lava no alvo (ex.: seed 16), acionar a alavanca conclui as barreiras. `AdventureLavaRuntime` (dispositivo) → `AdventureBarrierRuntime.solve`. CA; P: validação manual.

## Lava rara e tesouro variável na F1 — 15E.4E (24/12/2026)
- DD (usuário): lava com 10% do peso na F1 (alvo 3–5% das partidas); Lâmina lunar fora das partidas naturais; tesouro cercado = fonte do planejamento comum (equipamento pelo orçamento compartilhado; senão regra de puzzle de nível 1: 30% $ 20–30, senão 1 poção HP/mana); **nunca habilidade**; baú vermelho; abrir não drena.
- Implementação: peso em `AdventureObstacleSelectionPolicy` (F1; `VERSION` mantida); `AdventureRewardRuntime` (`lava-treasure`, `mountLavaTreasure`); Lâmina só com `production=false` (demonstração).
- CA: `lava-treasure.test.js`; `lava-sokoban-boots.test.js` agora reproduz o peso antigo de forma dirigida (28/263). Testes com seeds anteriores à 15E.4E usam `createLoader(..., {oldLavaWeight:true})`. P: validação manual.

Observações da auditoria (não são decisões): lava 4,3% em 300 padrão e 4,8% em 1500; sem convencional 16% (era 27%); **sem equipamento algum 13% (era 8%)**; extra de 20% quase nunca vira 2º convencional.

## Lava ambiental (spatial) na F1 — 15E.4E.1 (25/12/2026)
- DD (usuário): ambiental em 15–20% das partidas padrão, com frequência própria; funcional mantém 3–5% (peso 0,1); um mapa com lava por fase; ambiental é só terreno (sem botas, tesouro, dreno, dependência ou orçamento).
- Implementação: sorteio próprio `ambientLava` (44%, stream separado) na política; `AdventureLavaPhasePlan.appendAmbient` roda por último, como o puzzle de canto, só em mapa livre; protocolo revalida por repetição; na seleção funcional `lava:spatial` conta como `optional` (já resolvia igual).
- CA: `lava-ambient.test.js`. P: validação manual.

Observações da auditoria (não são decisões): padrão 16,7% ambiental e 4,3% funcional; dificuldade 3 tática só 2% ambiental (quase sem mapa livre); teto padrão ~40% (38% sem mapa livre, 18% com mapa que não aceita o terreno).

## Buracos padronizados e dano de queda — 15E.4E.2 (25/12/2026)
- DD (usuário): no Aventura todo buraco derruba (alavanca, disparadores de canto e de passagem); dano `max(1, round(HP máximo efetivo × 0,10))`, sem Defesa, variância ou dificuldade; pode matar. Tradicional segue com 1.
- Implementação: `AdventureProjectileRuntime` marca os blocos 8 no `PitFallSystem`; percentual em `AdventureCombat` (`config.fallDamageRatio`, `fall()`). Geração e certificadores inalterados (já tratavam o buraco como parede no percurso).
- CA: `pit-fall.test.js`. P: validação manual.

## Arena de combate opcional — 15E.4F.1 (25/12/2026), somente dirigida
- DD (usuário): arena opcional em canto, piso `assets/floor.png` (192,672,48×48; o pedido citava floor.webp, que não existe); orçamento próprio de **75%** do orçamento do mapa hospedeiro (arredondado para cima), mínimo 2 inimigos, espécies podem repetir; equipamento só ao concluir; baú vermelho provisório.
- Implementação: `?bmAdventureArena=1` (só na F1 natural) → `AdventureArenaPlan.append` por último (mapa livre, região 6–8 com uma porta, reserva portais/inimigos/recompensas) e `AdventureArenaRuntime` + `CombatArena` nativo; equipamento pelo `planEquipment`, fora do orçamento compartilhado.
- Sem elite própria: o elite da fase continua único. CA: `arena.test.js`. P: validação manual; 15E.4F.2 (sorteio natural e orçamento compartilhado, 1 arena por fase).
- 25/12: usuário validou manualmente a arena da seed 9 tática (dificuldade apropriada; manter 75%). 15E.4F.1.1: no Aventura o necromante fica sempre voltado para baixo (só visual, sem acompanhar Lyra), fixado em `AdventureCombat.createEnemy`. CA; P: validação manual da orientação.
- 25/12, 15E.4F.1.2 (só arenas do Aventura): na ativação, inimigos sobre a porta, meio dentro ou a menos de meia hitbox dela vão para o ponto externo válido mais próximo; quem não é participante fica sem atualização (estado preservado) e não troca dano; tiros hostis em voo são removidos; corpos de caveira fora param. Predicado `CombatArena.suspended/holds`, derivado da arena ativa (sem estado no inimigo). Sem posição válida, a arena aguarda. CA: `arena-isolation.test.js`; P: validação manual.

## Arena natural — auditoria 15E.4F.2 (25/12/2026), nada consolidado
- 300 seeds F1 padrão: hoje 0/1/2 equipamentos = 13,0/85,7/1,3%. Colocação certificada: arena por último 41%, antes do canto extra e da lava 58% (73% com limite de paredes 10% em vez de 5%). Recusas principais: geometria (limite de paredes, não a regra de canto), sobreposição e falta de mapa livre; composição nunca.
- Proposta (PD, aguarda o usuário): seleção coordenada por sorteio entre as fontes, reservando antes do canto extra e cedendo quando tomaria a lava: arena 25,7%, equipamentos 9,3/83,7/7,0% (limite 10%: 33,7% e 8,7/81,7/9,7%), lava ambiental inalterada. Exige levar fontes/habilidades/sorteio de equipamento para módulo puro usado pelo Worker.

## Arena natural — 15E.4F.2.1 (25/12/2026), implementada
- DD (usuário): estratégia C protegendo a lava ambiental; limite 10%; queda do canto extra aceita; 1 arena por fase, dentro do orçamento compartilhado. Sorteio de habilidades/fontes em `AdventureRewardSelection` (planejador e runtime). `bmAdventureArena=1` continua dirigido e fora do orçamento.
- O limite de 10% do localizador conta TODAS as células alteradas (erguidas + removidas), não só paredes novas como a auditoria descreveu: medido média 6,9%, máx. 9,8%; paredes erguidas máx. 5,1%.
- 25/12, DD definitiva para a F1 (usuário): limite de 10% de células alteradas, contando paredes erguidas E removidas; manter o critério atual. Resultados quantitativos da integração natural aprovados (não equivale a validação manual). Pendência encerrada.
- CA: 300 seeds: arena 37,7%, equipamentos 0/1/2 = 8,3/83,0/8,7%, ambiental 16,7%. `arena-natural.test.js`; suíte 156 arquivos, 23 falhas antigas. P: validação manual.
- 25/12, 15E.4F.2.2: inimigos suspensos pela arena seguem com animação de repouso (só `frame`), sem piscar/cara de dano congelados; escudeiro aparece parado. Estado lógico continua congelado. CA; P: validação visual.

## Espaçamento na arena do Aventura (25/12/2026)
- Causa: `bmSeparateEnemies` no Aventura só separa elegíveis da navegação, e `AdventureEnemyNavigation.eligible` vetava qualquer arena ativa; participantes chegavam a 0 px (seed 3). Surgimento estava correto (≥64 px).
- Correção: participantes da arena passam pelo mesmo critério (`eligible(s,e,true)`); a navegação BFS seguia desligada na arena (ligada na 15M.1D.2A, abaixo). Regra: distância mínima = soma dos raios, `min(8, menor lado da caixa/2)` (12 px para caixas 12×12), correção limitada por quadro (mínimo medido ~10–12 px; transitório de 5,5 px com convencional na sala).
- CA: `tests/adventure/arena-spacing.test.js`. M: validada pelo usuário em 25/12.
- DD (usuário, 25/12): escudeiro e necromante permanecem fora da separação convencional, por terem movimentação distinta. Possibilidade futura, não autorizada: separação assimétrica (os demais respeitam o espaço deles, sem deslocá-los).

## Navegação na arena e escudeiro em quina — 15M.1D.2A (01/01/2027, sem avaliação manual)
- O veto à arena em `eligible` existia desde a criação do arquivo (09/12), antes das arenas da Aventura, sem regra registrada por trás. Quem isola a arena são as barreiras (tipo 13, sólidas no mapa vivo), `suspended`/`canContact` e `confine`.
- Agora só os participantes navegam na arena. Não há máscara de células: com as barreiras fechadas, o piso alcançável de dentro é exatamente o da arena (143 arenas de 480 fases).
- Com caminho livre na arena, passo e direção do sprite são os nativos (`plain`); a navegação assume só depois de 0,2 s travado. Ligar tudo como no mapa aberto trazia o desvio de aglomeração e, em sala retangular, 4 de 116 inimigos deixavam de alcançar Lyra em 20 s.
- Escudeiro: o alvo alternava entre Lyra e o ponto de contorno quando a reta passava rente à quina, e cada troca custa uma virada (0,4 s e mais 0,5 s de intervalo). `detour` agora só larga o contorno com 2 px de folga de cada lado e mantém o ponto enquanto ele estiver num caminho mais curto até ela. Tempos de virada, velocidade e escudo não mudaram.
- Parar para virar com Lyra correndo em volta é a mecânica do escudeiro: em sala vazia ele fica parado 13,7% do tempo, igual antes e depois. Não tratar como bloqueio.
- Conhecido, não corrigido: no mapa aberto, inimigo encostado em Lyra pode trocar de lado a cada quadro (só o sprite). O contrato de `enemy-facing.test.js` é olhar para onde andou.

## Progressão e XP da F1 — auditoria 15G.1 (25/12/2026, somente leitura; valores de XP, HP e puzzles superados pela 15G.2)
**DD (usuário):** puzzles não concedem XP; XP vem do combate (arenas: pelos inimigos derrotados); recompensa material independe de XP; balanceamento fase a fase, escopo F1; gelo adiado; distribuição temática e decoração procedural pendentes.

**Implementado:** XP só na morte definitiva por Lyra (`awardEnemy`), valor do catálogo × (1+0,05×(D−1)); invocados/reanimados/mímico = 0. Curva `round(100+40×(n−1)^1,35)`, sem limite, excedente mantido; 3 pontos por nível; nível não cura HP nem Mana. Puzzles: `claimPuzzleReward`/`awardMilestone` sem chamador em produção; único registro real usa `{}` (XP 0, carga 0). Elite natural tem 2× HP e 1,5× dano/defesa com o **mesmo XP do comum** (o multiplicador por custo só vale com `bmAdventureVariantBudget=balanced`). Elites só no orçamento `tactical`. Ultimate nunca é desbloqueada em jogo normal (`unlockAfterVictory` sem chamador) e puzzles não a carregam (diverge de "carga por inimigos e puzzles").

**Resultados (CA, seeds 1–100 padrão D1 / 1–50 D3 tática, geração sync real):** XP médio limpando tudo 666 / 1171 (nível 4–5 / 5–6); com arenas 701 / 1220; caminho mínimo 412 / 714 (nível 3–4 / 4–5). Arena (39% / 30% das fases): +90 / +165 XP, um nível a mais em 20/39 e 2/15. Portal para mapa não visitado exige mapa limpo; voltar não exige. Lava da amostra nunca bloqueia progressão; só a porta com chave obriga desvio. Conferido em runtime headless (seeds 46 e D3 3): totais batem e revisita não recria inimigos.

**Recomendações (NÃO aprovadas):** decidir o XP do elite; decidir a carga de Ultimate por puzzles; validar em jogo ritmo e recompensa de ramo sem combate; não mexer na curva antes do chefe; rotina morta de XP de puzzle é remoção opcional de baixa prioridade.

## Progressão e XP da F1 — 15G.2 (25/12/2026)
**DD (usuário):** XP base morcego 40, diabinho 40, caveira 50, ogro 60, escudeiro 40, necromante 60, configurável por espécie no catálogo e não derivado do custo; multiplicador de dificuldade `1+0,05×(D−1)` mantido. Elite = 200% da versão convencional, aplicado uma vez. Ganho de HP máximo por nível natural ou ponto em HP preserva o HP já perdido; não cura mana, não revive e não vale para equipamento, habilidade, efeito temporário ou recálculo. **Resolver puzzle, coletar sua recompensa ou atravessá-lo não dá XP nem carga de Ultimate (definitivo).** Recompensas acessíveis podem ser obtidas sem eliminar todos os inimigos convencionais; arenas mantêm conclusão própria. Curva, nível inicial, 3 pontos por nível e demais custos mantidos. Configuração padrão é a referência de balanceamento da F1; nível 4 é referência preliminar (não meta) para o primeiro chefe. Desbloqueio da Ultimate após vitória não foi pedido nem implementado.

**Implementado (CA):** `AdventureProgression.config.eliteXpMultiplier=2` em `rewardFor` (substitui o XP por razão de custo de `bmAdventureVariantBudget=balanced`; nunca acumula; `VariantRewards.project` informa o mesmo valor). `syncHealth(scene, hpAntes)` só recebe `hpAntes` de `grant` (subida de nível) e `allocate("hp")`. `registerPuzzle` recusa `xp≠0` e `ultimate`; `claimPuzzleReward` só marca o resgate. `awardMilestone` e `Ultimate.awardPuzzle` permanecem (genéricos/demo). Cache: `bmXpBalance=1`. Teste: `tests/adventure/xp-balance.test.js`.

**Medição (mesmas seeds da 15G.1; composição idêntica, só `xp` mudou):** padrão D1 limpando tudo 666→718 XP (nível 4/5: 73/27%→52/48%); com arenas 701→757; caminho mínimo 412→446 (nível 3/4: 55/45%→42/58%); arena +90→+100; XP médio por inimigo 41,4→44,7. D3 tática: 1171→1359 (nível 5/6: 28/72%→6/7: 76/24%); com arenas 1220→1414; mínimo 714→798; arena +165→+183; elite contribui +46 por fase. Um nível a mais limpando tudo: 21% (D1) e 52% (D3).

**P:** validação manual. Caveira elite em D2/D4 dá 106/114 (2× o valor arredondado), 1 XP de diferença para arredondar uma única vez. Só no debug `bmAdventurePoints=demo`, repor e realocar HP cura de novo. `experimentalEnemyXp` (sala experimental antiga) não foi alterado. `consolidation.test.js` já falhava antes (trecho de teste ausente).

## Prólogo e sistema de mensagens — 15H.6B (26/12/2026)
- CA: `utils/MessageSequence.js` (tempo e comandos), `MessageWindow.js` (diagramação e desenho), `AdventurePrologue.js` (só as 10 páginas), `AdventureIntro.js` (ilustração, música, transição). `GameOver.js` chama no início pelo título e, enquanto ativo, bloqueia pausa e simulação e consome os comandos.
- DD: toque na ação completa e depois avança; segurar acelera sem virar página; cancelar (Esc/J ou Start/botão de disparo) pula tudo; `interlude.ogg` uma vez, sem loop, fade ~1 s; toca só em Jogar → Modo Aventura.
- CA: reiniciar a partida (derrota ou pausa) não repete o prólogo (interpretação).
- CA: `tests/adventure/intro.test.js` e Edge headless pelo título (plano idêntico com, sem e cancelando). M (usuário, 27/12/2026): validados em runtime; prólogo e sistema de mensagens aprovados.

## Portão da antessala — 15I.4 (27/12/2026)
- DD (usuário): estados fechado, aguardando, abrindo (0,8–1,2 s), aberto e transição; só abre com a fase realmente disponível; cerca de 600 ms de portão fechado à vista, em paralelo ao planejamento; entrada só ao atravessar o portão aberto.
- CA: o tempo à vista conta depois do prólogo e do fade de entrada; abertura de 1 s em tempo simulado (pausa e perda de foco a suspendem). Em sync ou fallback o planejamento roda antes de abrir; falha mantém o portão fechado, mostra um aviso e tocá-lo tenta de novo. Som `door`, uma vez por entrada.
- P: validação manual em Edge e LibreWolf, inclusive do som.

## Música de Game Over do Aventura (27/12/2026)
- DD (usuário): a derrota no Aventura toca `assets/redsnow.ogg`; o Tradicional mantém `gameover.ogg`. Escolha em `updateDefeatMusic` (`GameOver.js`, tag `bmGameOver=7`).
- CA: o arquivo não tem LOOPSTART/LOOPLENGTH, então toca uma vez (12,7 s), como `gameover.ogg`. Edge headless: derrota, reinício e volta ao título nos dois modos, inclusive com `boss.ogg` tocando antes, sem faixas sobrepostas.
- P: validação manual. CA (15J): a música do chefe não volta a tocar ao reiniciar.
## Chefes e Talos — 15J (27/12/2026)
- DD (usuário): Talos anda a 65% de Lyra; contato 24; Defesa 35 (10 na recuperação); segunda etapa a 50% do HP, com transição de 1,5 s vulnerável; imune à paralisia; nunca divide o lugar com Lyra; seis ataques (parâmetros em `AdventureBossCatalog.js`, conferidos no teste). Investida contra a parede: parada de 150 ms e tremor de 200 ms/3 px, sem mexer na HUD. Recompensa: 1.000 XP uma vez, 40–60 de ouro, equipamento em baú azul, sem cura.
- M (usuário, 27/12): mecânicas e duração do combate com HP 1200 aprovadas; recompensas e política da IA mantidas.
- CA: a mesma forma geométrica serve à marcação, ao dano e à rota de fuga (`AdventureBossAttacks.js`). `boss 2.ogg` começa após o diálogo, com loop pelos metadados, e some na derrota; Lyra derrotada toca `redsnow.ogg`; `interlude.ogg` toca em loop no interlúdio.
- P: sons e ganhos sem aprovação auditiva específica. O "Causa da morte: Desconhecida" do Aventura foi corrigido em 28/12 (ver o fim deste arquivo).
## Moldura das mensagens (27/12/2026)
- CA: traços verticais e emendas na caixa vinham de `MessageWindow.paintWindow`: a célula `vine-brown` era ampliada inteira (96→108 px) e só depois recortada, e o trecho repetido (px 44–52) ficava entre dois ornamentos. `hud.png` está íntegro.
- CA: cada lado repete um trecho de madeira lisa próprio (`SIDES`) e cada peça é copiada 1:1 antes de ampliar. Vale para prólogo, chefes e futuros NPCs; outra moldura que não seja `vine-*` exige medir novos trechos. Teste `tests/adventure/message-frame.test.js`; tag `bmFrame=1`; comparações em `BlueMoon-comparacoes\15J-moldura`.
- P: validação visual do usuário em Edge e LibreWolf.
## Talos — 15J.1 (27/12/2026)
- DD (usuário): recuperação da Investida Inexorável 1,2 s (era 1,8), com ou sem parede, contada após a parada de 150 ms; dano das Flechas da Sentinela 24 (era 20) e do Círculo da Condenação 26 (era 22); demais valores mantidos. Diálogos definitivos fornecidos pelo usuário, em `AdventureBossDialogues.js`: não reescrever.
- DD (usuário): segunda etapa com armadura mais escura, azuis em carmesim e círculo alaranjado, dourado preservado; muda ao longo da transição de 1,5 s e fica até o fim. Partida nova começa com a aparência original.
- CA: `assets/boss1-overload.png` gerado offline por remapeamento de matiz (script em `BlueMoon-comparacoes\15J.1`), mesma transparência; o jogo só mistura as duas folhas (`skin` da etapa no catálogo, `tone` no Fighter). Derrota no meio da transição conserva a mistura daquele instante.
- CA: diálogo final → animação de derrota → recompensas → saída. O diagnóstico `bmBossDialogue=demo` foi removido.
- P: validação manual da 15J.1; o retrato de Talos continua azul (retratos existentes).
## Música das fases do Aventura (28/12/2026)
- DD (usuário): `dungeon 1.ogg` toca nas fases de temática Fortaleza, qualquer que seja a geometria dos mapas; começa no primeiro mapa após o portão, segue contínua entre mapas e revisitas, some no fade do corredor do chefe. Demais temáticas ainda sem trilha.
- CA: `utils/AdventureMusic.js`, tabela `tracks` (temática → faixa); nova temática só acrescenta uma entrada. O módulo também é o dono do tocador para chefe e interlúdio (extraído do BossRuntime). Pausa, volume e foco seguem o menu de pausa comum (35% na pausa).
- CA: reinício e título silenciam a faixa; no Game Over toca só `redsnow.ogg`, sem retomada. P: validação auditiva do usuário.
## Resultados da fase (28/12/2026)
- DD (usuário): atravessar o portão da arena abre os resultados; nunca abrem sozinhos após a vitória. Só quatro indicadores: tempo ativo, inimigos derrotados, dano infligido e dano recebido. Sem notas, ranking, bônus, penalidade ou cura. Contam da entrada no primeiro mapa até o portão, por fase; Partida nova zera. Consolidação da Partida e placar não autorizados.
- DD (usuário): inimigos = mortes definitivas com a elegibilidade do XP (invocações e quedas temporárias fora) mais o chefe, uma vez. Dano = HP realmente removido, sem excedente; o causado a invocações conta; cura não reduz o recebido.
- DD (usuário): apresentação em 1,5 s; um novo acionamento da confirmação sai a qualquer momento; botão já pressionado não conta. `victory.ogg` toca uma vez, sem loop, e some em 200 ms na saída.
- CA: o tempo usa a duração real do quadro (até 0,25 s), então não depende do FPS. Ficam fora pausa, menus, mapa aberto, diálogos do chefe, foco perdido e os fades entre mapas (simulação parada).
- CA: no interlúdio, Lyra só age depois de soltar o botão que fechou a tela. Sem foco, a apresentação espera e a música cai a 35%, como na pausa.
- M (usuário, 28/12): tela de resultados da fase aprovada.
## Vesper, o Senhor das Farsas — 15L (28/12/2026)
- DD (usuário): 900 HP e Defesa 20 (iniciais, configuráveis); voa sem perseguir Lyra, a 80% e depois 105% da velocidade-base dela; ilusões a 85% de opacidade e sem sombra, indestrutíveis, fora de vida, dano, XP e estatísticas; acertar o verdadeiro dissolve todas e dá cerca de 2 s de janela. Sem falas no combate. Recompensa igual à de Talos.
- DD (usuário): a Grande Farsa só ocorre com o HP em zero, uma vez, por qualquer fonte fatal. Nela ele é invulnerável, a barra fica vazia, a música e o tempo seguem; recompensa e diálogo só depois. Lyra morrendo nela é Game Over comum, sem recompensa. É opcional por chefe: Talos não tem.
- CA: os números estão em `AdventureBossCatalog.js`. Farsa de cerca de 9,9 s, pico de 106 projéteis, projétil a 80% de Lyra e dano 9. Contato 22; cópia fere metade, com 0,8 s de carência ao surgir.
- CA: fuga verificada só com a velocidade-base, de nove posições, inclusive cantos: Rasante, Cárcere, Profecia (mesmo fugindo das seis marcas), Travessia e Farsa. É limite geométrico, não prova de dificuldade justa.
- CA (bot simples, nível 4, sem Ultimate): Vesper 26–39 s e Talos 28–35 s; o bot não substitui o jogador.
- M (usuário, 28/12): batalha aprovada, mais difícil que Talos, porém justa e criativa. Grande Farsa aprovada: difícil de esquivar, aceitável pelo dano individual reduzido. Sem rebalanceamento geral.
- DD (usuário, 15L.1): Presas do Engano tem 500 ms de concentração de energia crescente, em voo e presa ao emissor; depois pulsa até o último disparo e se dissipa. Só avisa quem vai atirar, cópias inclusive. Sem linhas de trajetória: indica a conjuração, não a direção. Cadência, velocidade, dano e mira inalterados.
- CA (15L.1): `charge` em `AdventureBossPhantoms.js` lê o estado do ataque a cada quadro, sem efeito solto que possa sobrar; quem atira é escolhido no início da preparação (antes, no primeiro disparo). M (usuário, 28/12): 15L.1 aprovada.
- P: confirmar o retrato (`bossportrait.png`, segundo quadro) e a recoloração (`fury` magenta, adotada; `ember` por `bmBossTint=ember`); `boss 2.ogg` é provisória.

## Causa da morte e nomes dos ataques de Talos (28/12/2026)
- DD (usuário), nomes definitivos: `smash` Martelo do Guardião; `charge` Investida Inexorável; `arcane` Decreto de Ruína; `volley` Flechas da Sentinela; `bombard` Julgamento dos Céus; `radial` Círculo da Condenação. Dano passivo: "Contato". Só apresentação; identificadores e parâmetros iguais. Fonte única: `AdventureBossCatalog.js`.
- DD (usuário): a causa é a fonte do golpe que zera o HP, nunca o último inimigo ou ataque. Inimigo pelo nome oficial, com "Elite" quando for elite; caveira invocada é "Caveira", não o necromante; chefe mostra nome completo e ataque, em linhas próprias. Sem histórico de mortes nem estatísticas no Game Over.
- CA, nomes dos perigos: Espinhos, Lava, Abismo (puzzle do abismo), Buraco (alavanca e disparadores), Mímico, Disparador hostil, Energia mágica (espelhos). Variante comum de fases futuras usa só o nome da espécie. HP zerado sem golpe continua "Desconhecida".
- P: validação manual em Edge e LibreWolf.

## Refúgio Astral (15K.1B, 28/12/2026)
- DD (usuário): área segura. Espada, magia e Ultimate não executam nada; na exploração, o botão da espada só conversa com Aion, por novo acionamento e de perto (frente ou lados). Portais são por travessia física. Sem recuperação automática; consumíveis e menus funcionam; sem mapa.
- CA: bloqueio na origem (condições da espada e da magia em `index.html` e `AdventureUltimateRuntime.activate`). Ao entrar, efeitos de estado em Lyra e Ultimate ativa terminam; a carga guardada permanece, pela regra já existente do fim de fase. Chegada de 0,95 s sem controle.
- CA (15K.3): o botão perto de Aion abre o menu Comprar / Aprimorar equipamento / Conversar / Sair (serviços desde a 15K.5 e a 15K.6; teclado e controle; Esc ou magia cancela), e a conversa volta a ele. O botão que abre não confirma, e nada age até todos subirem. No diálogo automático Lyra anda até Aion na própria velocidade e o menu não abre sozinho.
- CA (15K.3): sem Aion, a sala fica igual, mas sem sprite, sombra, colisão, interação ou encontro, e com o selo apagado e parado.
- CA: `magical.ogg` em loop toca uma vez por visita e some em 1,2 s ao atravessar; `interlude.ogg` só no prólogo. O consumível aparece por 1,6 s ao trocar ou usar.
- DD (usuário, 15K.1B.1): a HUD do Refúgio reduz só a informação, nunca o tamanho: retrato, barras, fontes e ouro iguais aos da HUD convencional, em dois painéis, sem a faixa. CA: usa `BMAdventureHUD.vitals` e `purse`; o conjunto fica 6 px acima e à esquerda para livrar o arco esquerdo; o painel do ouro cresce com o valor.

## Economia da F1 — auditoria 15K.4A (28/12/2026, somente leitura; **números superados pela 15K.4A.3**)
- Escopo: 400 seeds padrão e 60 pareadas em seis configurações de URL. Relatório, dados e scripts em `BlueMoon-comparacoes\15K.4A`.
- CA, regras vigentes: comum 18% coração, 40% ouro (1–3); elite 80% ouro (5–10), 10%/10% poções; coração opcional 30% vira baú de 15–25; puzzle material 30% ouro (20–30 N1–N2, 30–50 N3–N4), mas habilidade e equipamento têm prioridade; arena paga por inimigo e equipamento; Talos e Vesper 40–60 e um incomum. Dificuldade muda a quantidade de inimigos, não o valor. O jogo normal só usa a configuração padrão, logo **sem elites**.
- CA (medido): fase com 0/1/2 equipamentos 6,8/83,3/10,0%; arena 40,7%; puzzle em ouro em 8% das fases; ao menos uma poção em 19%. Cinco partidas em Node iguais à coleta; Edge headless com HUD, resultados e Refúgio.
- **Estimativa por modelo, não telemetria** (perfis mínimo / intermediário / completo): saldo mediano 59 / 67 / 80 (P10–P90: 49–68, 54–88, 59–105); antes do chefe 8 / 15 / 30; chefe 86 / 72 / 62% da renda média; categorias de equipamento vazias depois do chefe 2,3 / 1,9 / 1,6. A variação entre seeds vem dos baús opcionais em ouro.
- CA (achados, não corrigidos): moedas do chefe não recolhidas são perdidas ao sair da arena; o ouro do chefe não segue o crescimento de 25% por fase; a faixa `free` (10–20) não é usada.
- PROPOSTA, não aprovada: preços como proporção da mediana intermediária: poção 10–15%, melhoria +1 35–45%, comum 45–55%, incomum 80–90%.
- Tratado na 15K.4B: preços, estoque, número de ofertas, ofertas em categorias ocupadas, moedas do chefe não recolhidas, ouro do chefe nas fases seguintes.

## Elites — auditoria 15K.4A.1 (28/12/2026, somente leitura)
- CA: sorteio natural (`AdventureElitePlan` + `AdventureEliteDeployment`): 1 elite por fase, em mapa opcional que não bloqueia a saída nem outros mapas; **substitui** um inimigo já colocado (mesmo elenco e custo). Condição em `AdventurePhasePuzzles.variantDeployment`: `budgetMode==='tactical'`. Padrão sem parâmetro: `scaled`. Dificuldade não interfere.
- CA: política por fase (`eliteFrom`): caveira, morcego e diabinho F1; ogro e escudeiro F2; necromante F3. Só a F1 é gerada, logo os três últimos só aparecem com `bmAdventureBudget=tactical&bmAdventureElite=<espécie>`. `bmAdventureElite` sem `tactical` não faz nada.
- CA: `tactical` também troca o elenco para as seis espécies com sorteio por sinergia; no padrão, escudeiro e necromante não aparecem nem como comuns. Grafo, puzzles e orçamento-alvo ficam iguais (8 seeds pareadas).
- CA: a condição é a mesma desde `2be9a1c` (10/12), que criou os elites; nenhum commit posterior os desligou. Não foi encontrada decisão registrada de mantê-los fora do jogo normal nem de ativá-los.
- CA (medido): elite em 0/20 fases padrão, 19/20 táticas D1, 20/20 táticas D3. HP 2×, dano e defesa 1,5×, XP 2×, ouro 80% e poções 10%/10% funcionam; 19 suítes passam.
- Decisões tomadas na 15K.4A.2; os itens acima sobre ativação e recompensa descrevem o estado anterior a ela.

## Elites no jogo normal e recompensa — 15K.4A.2 (28/12/2026)
- DD (usuário): elites naturais na partida do menu; no máximo um por fase, só em mapa opcional que não bloqueia progressão, nunca na arena; `eliteFrom` mantido; substituição direta, sem `balanced`; atributos inalterados.
- DD: recompensa do elite = **ouro garantido (F1 15–30, ×1,25 por fase) + um único sorteio extra: 20% poção de HP, 20% poção de Mana, 60% nada**. É exceção deliberada à exclusividade das recompensas materiais, só para elites; puzzles e demais fontes seguem exclusivos.
- DD: o ouro do chefe não recolhido ao sair da arena é perdido (sem coleta automática); o chefe continua sendo a principal fonte de renda.
- CA: `AdventurePhasePuzzles.variantDeployment` exclui apenas `budgetMode==='fixed'` (antes exigia `tactical`); `bmAdventureElite=off` desliga; forçar espécie continua exigindo `tactical`. `AdventureMoney.economy.elitePotionChance`, `AdventureCombat.elitePotion`. Cache `bmElites=1`.
- CA (medido): 120 seeds padrão e 30 em D3, todas com exatamente um elite (padrão: morcego 49, diabinho 43, caveira 28); plano idêntico ao anterior fora das marcas de elite; assinatura sync=Worker no Edge (seeds 1, 5, 9).
- Risco conhecido: o puzzle de canto extra é recusado se remover o elite já escolhido (`enemy-deployment`, regra anterior); não ocorreu nas 150 seeds.
- M (usuário, 28/12): aprovada. Caveira elite recolorida na seed 1, 18 de ouro. DD: a recoloração original identifica os elites; não acrescentar aura, ícone ou outra marca. P: LibreWolf; auditoria econômica (15K.4A.3).
- Seis espécies comuns na F1: decidido na 15K.4A.2.1. Medição anterior: `bmAdventureBudget=expanded` já faz isso sem as sinergias do `tactical`: mesmo orçamento e grafo, mas em 40 seeds mudou lava em 7, arena em 2 e puzzle extra em 2; a arena continua com quatro espécies.

## Elenco definitivo da F1 — 15K.4A.2.1 (28/12/2026)
- DD (usuário): caveira, morcego, diabinho, ogro, escudeiro e necromante comuns desde a F1, com composição tática, também nas arenas opcionais; orçamento, atributos, recompensas e política de elites inalterados; sem elites na arena; variar entre seeds, sem exigir as seis por fase.
- CA: perfil padrão passou de `scaled` a `tactical` em `AdventurePhasePlanner` (só muda elenco, sorteio ponderado e posicionamento dos pares). `AdventureArenaPlan.roster` usa a mesma ponderação (`AdventureEncounterTactics.choose`, contexto compacto/opcional) sobre os mesmos candidatos. `bmAdventureBudget=scaled` reproduz exatamente o elenco antigo (20/20 seeds). Cache `bmRoster=1`, `bmElites=2`.
- CA (165 seeds pareadas, D1): inimigos por fase 15,98→15,97; gasto 67,0→66,9; morcego 35%, diabinho 20%, escudeiro 18%, caveira 11%, ogro 9%, necromante 9%; encontros com par tático 18,5→52,9%; arena 40,0→41,8% (escudeiro em 31 e necromante em 8 de 69). Puzzles, lava, abismo, equipamentos e habilidades sem mudança sistemática. Todos certificados; assinatura sync=Worker no Edge (seeds 39 e 59).
- CA: elite em 163/165 (seeds 6 e 89 sem espécie elegível em mapa opcional válido); nenhuma recusa de puzzle extra por elite.
- Limite conhecido, não corrigido: dois morcegos + escudeiro + necromante na arena (só D3; seeds 27 e 33 com arena forçada) chegam a 3,8 px em 0,4% das amostras. Separação de inimigos não foi alterada.
- M (usuário, 28/12): aprovada em runtime. Observação: escudeiro e necromante comuns juntos não mudam de forma expressiva a dinâmica do combate; o resultado é adequado, pois as espécies não foram concebidas para sinergias. DD: não criar sinergias nem alterar o combate por isso. P: LibreWolf.

## Economia da F1 — auditoria atualizada 15K.4A.3 (28/12/2026, somente leitura)
- DD (usuário): o chefe deve seguir como principal fonte de renda (40–60 na F1), e sua participação alta não é anomalia; perder o ouro do chefe por sair sem coletar é intencional, sem coleta automática; exploração opcional deve compensar, não só em ouro; recompensa material de puzzle continua exclusiva, com o elite como exceção; sem garantia artificial de renda mínima.
- CA: mesmas 400 seeds da 15K.4A, configuração do menu. Coleta conferida: 400/400 iguais no código antigo e 8/8 partidas completas em Node. Relatório, dados e scripts em `BlueMoon-comparacoes\15K.4A.3`. Perfis são modelos, não telemetria.
- Saldo P10/P25/mediana/P75/P90: mínimo 49/54/59/64/68; intermediário 58/68/81/93/105; completo 79/88/99/113/127. Mínimo observado 41. O aumento vem dos elites; o elenco é neutro em ouro.
- Renda média no completo: chefe 50,3 (49%), elite 21,9 (22%), baús 14,7, comuns 12,0, puzzles 1,9. Chefe: 85% no mínimo e 62% no intermediário.
- Explorar tudo rende até 5 de ouro em 2,2% das seeds (antes 21,5%); ganho mediano 41 (antes 22). Nenhuma seed tem retorno global fraco do mínimo ao completo: sempre ao menos uma habilidade a mais; em média +1 equipamento, +347 XP antes do chefe.
- Sem nenhuma poção: 99% / 67% / 49% das seeds (antes 100/88/81%). Elites dão 0,39 das 0,67 poções médias do completo. Slots vazios depois do chefe: 2,3 / 1,9 / 1,6.
- EXP (substituído pelos preços da 15K.4B): poção 8–10, aprimoramento 28–34, comum 34–40, incomum 60–70. Todos pagam até 40; de 55 em diante os perfis se separam.
- Decidido na 15K.4B, menos o ouro do chefe: preços; se o perfil mínimo deve poder comprar um incomum; número de ofertas e se consideram slot ou construção; estoque de poções; ouro do chefe fora do crescimento de 25% por fase (só importa a partir da F2).

## Loja de Aion — 15K.4B (política) e 15K.5 (implementação), 28/12/2026
- DD (usuário, 15K.4B): Poção de HP 10, Poção de Mana 10, equipamento comum 35, incomum 60. Por encontro: 3 poções de cada, 2 comuns e 1 incomum, todos +0. Sem renovação, venda, desmontagem, desconto, crédito ou inflação por fase; o preço depende só da raridade; sem raro, épico ou lendário.
- **Revogado na 15K.6** (preços de aprimoramento da 15K.4B): comum 15 / 30 / 45; incomum 25 / 50 / 75.
- DD: comprar equipamento é equipar; o anterior é descartado sem compensação; não há inventário de equipamentos. Confirmação "Cancelar" (inicial) / "Comprar e equipar". Oferta esgotada continua visível. Comprar não é conversa. A loja só existe com Aion presente; ao fechar, volta ao menu dele.
- DD (usuário, 15K.5.1): toda compra de consumível pede confirmação, uma por unidade, com "Cancelar" selecionado; sem compra em lote. CA: janela pequena com item, 1 unidade, preço, saldo e saldo após a compra; volta à lista na mesma oferta.
- Sorteio, DD (usuário, 28/12): três slots diferentes, peso 1,5 para vazio e 1,0 para ocupado, e as duas exclusões abaixo. CA: o incomum cai em qualquer um dos três. Fora do sorteio: a Espada de ferro (nunca é oferecida no jogo) e o próprio item vestido na chegada (como no baú do chefe). Com dois ou mais slots vazios, três slots diferentes sempre incluem algum vazio.
- CA, estoque: sorteado uma vez, na chegada ao Refúgio, com fluxo próprio (`seed:fase:aion-shop-v1`), e guardado por Partida e fase.
- P: validação manual; efeito dos preços no jogo real (15K.7).

## Aprimoramento com Aion — 15K.6 (28/12/2026)
- DD (usuário): bônus de 100/125/150/175% do valor +0, aditivo; inteiros arredondados, 0,5 para cima; percentuais com decimais. Comum 10 / 20 / 30 (total 60); incomum 20 / 40 / 60 (total 120). **Substitui** os 15% por nível e os preços da 15K.4B. Motivo: comprar um incomum valia mais que aprimorar um comum, e alguns níveis não davam ganho. **15K.7.1C:** Cota de malha, Armadura de aço, Botas reforçadas e Grevas de aço têm tabela própria de Defesa; a regra passou a ser nenhum atributo cair e ao menos um subir.
- DD: garantido, sem falha, material, limite por encontro, transferência ou lote; +3 é o máximo. O preço depende só da raridade e do nível. Confirmação por aprimoramento, com "Cancelar" selecionado. O nível fica com o item na Partida e se perde ao substituí-lo, sem compensação. Não é conversa e não mexe no estoque.
- CA: os 24 itens ganham em todos os atributos em todas as transições; +0 inalterado. Sem cura: os máximos sobem, HP e Mana atuais ficam.
- CA: só aprimora item do catálogo com níveis. Botas antilava e Lâmina lunar (sem níveis) aparecem como "Não pode ser aprimorado".
- CA: percentuais fracionários usam vírgula nos menus de personagem, comparação e Aion.
- M (usuário, 28/12): validada em runtime. P: efeito na economia e no combate (15K.7).
- DD (usuário, 15K.6.1): falar com Aion pelo botão exige alcance, posição válida (nunca por trás) **e Lyra voltada para ele**; Aion não precisa estar voltado para ela, e nada a gira. Não vale para os diálogos automáticos. CA: `AdventureRefuge.facing`, pela `direcao` de Lyra; na diagonal, servem as duas direções que apontam para ele. P: validação manual.

## Auditoria do balanceamento integrado da F1 — 15K.7 (28/12/2026)
Relatório em `BlueMoon-comparacoes\15K.7`. 200 seeds × 3 perfis × 4 construções com rotinas reais; economia e XP da 15K.4A.3 reaproveitados (32/32 seeds idênticas). Escolhas do jogador são modelo e o bot dos chefes não representa um jogador.
- CA: nenhum erro de cálculo. Nível antes do chefe 3–5, depois 6–7; o chefe dá 56–69% do XP da fase e reduz a vantagem de explorar de 1,3 para 0,9 nível.
- CA: Mana não se regenera; a fase permite 10 a 15 magias, no máximo 18–24% do dano necessário (estimativa).
- CA: antes do chefe, um ponto em HP vale 5,95 de HP efetivo; em Defesa, 1,45 (2,15 contando curas).
- CA (até a 15K.7.3B; substituído na 15K.7.3C): Lâmina flamejante dava +2/4/6% em golpes contínuos, contra +10/19/28% da Maestria da espada (29 de ATQ).
- CA: comum +2 (30 G) alcança o incomum +0 do mesmo tipo, exceto Botas do vento; nenhuma estratégia de Aion domina em todas as construções.
- CA: nenhuma das 400 seeds carrega a Ultimate até 100 antes do chefe; o desbloqueio global ainda não tem chamada de produção.
- Referência da F2 (modelo): nível 7, 165 de HP, 45–53 de ATQ, 21–35 de DEF, 2–3 slots, até uma habilidade.
- Propostas decididas pelo usuário (28/12): fonte regular de Mana e recuperação ao iniciar a F2 **recusadas**; Defesa por ponto adotada como +3; habilidades reformuladas (seções abaixo); XP do chefe mantido.

## Habilidades e atributos: estado final da sequência 15K.7 (15K.7.5, encerramento documental, 30/12/2026)
Só consolidação: nada foi auditado nem alterado. Em divergência com seções antigas deste arquivo, vale esta tabela; detalhes na seção citada. "Aprovada" e "validada" são palavras do usuário já registradas; CA não é validação manual.

| Tema | Regra final | Estado |
|---|---|---|
| Defesa | Lyra 5 inicial, +1 por nível, +1 por ponto; K = 100/3 para Lyra e 100 para inimigos | 15K.7.1C, avaliada em runtime e aprovada para continuidade (29/12) |
| Atributos | Nível: HP +5, ataques +1, Defesa +1 e 3 pontos. Ponto: HP +5, Ataque físico +1, Ataque mágico +1 (e +2 de Mana máxima), Defesa +1 | 15K.7.1C e 15K.7.4E.1B, aprovadas |
| Equipamentos híbridos | Ao aprimorar, nenhum atributo cai e ao menos um sobe; com um atributo só, ele sobe sempre | 15K.7.1C, aprovada para continuidade |
| Vitalidade | +10/+20/+30 HP; II atordoamento comum −50%; III sem atordoamento comum (a invulnerabilidade não muda) | 15K.7.2, validada e aprovada |
| Guarda de ferro | +2/+3/+5 Defesa; II contato ×0,85; III contato ×0,75 e projétil ×0,85 | 15K.7.2, validada e aprovada |
| Passos ligeiros | +5/+10/+15% de velocidade; II lentidão de terreno −50%; III sem lentidão e com Reflexos | 15K.7.2, validada e aprovada |
| Reflexos | +40 pontos percentuais por 2 s só após ataque de inimigo ou chefe que tire HP; renova sem acumular. Lava, espinhos, quedas, puzzles, Mímico, efeitos periódicos e fonte sem autor não ativam, renovam nem cancelam | 15K.7.2.1, validada e aprovada |
| Maestria da espada | +3/+6/+9 Ataque; II anda a 50% no golpe; III anda livre; direção do golpe fixa | 15K.7.3B, validada e aprovada |
| Lâmina flamejante | 30/45/60% do golpe em 3 s, até 1/2/3 aplicações; só o Vesper verdadeiro mostra o fogo | 15K.7.3C, aprovada integralmente |
| Perfuração | Atravessa 1/2/3; +0/+10/+20% por inimigo já atravessado | 15K.7.4C, validada e aprovada |
| Concentração e magia carregada | +3/+6/+9 Ataque mágico; II carga de 150% (0,8 s); III também 200% com explosão (2,2 s no total); custo 5; dano cancela, salvo Vitalidade III; a redução de recarga encurta a carga | 15K.7.4C e adendo, validadas e aprovadas |
| Reserva e Sobrecarga | +10/+20/+30 de Mana, só a diferença preenchida; Sobrecarga II +15%, III +30% com 75% da Mana máxima antes de pagar | 15K.7.4D, aprovada |
| Mana | 50 + 2 por ponto **manual** em Ataque mágico + bônus diretos; os 2 pontos vêm preenchidos | 15K.7.4E.1B, aprovada |
| Convergência arcana | 10 s; salva a cada recarga efetiva × 0,15 (0,375 s sem redução); três projéteis a 100%, ±20°; sem Mana, espada ou carga; Mana por abate 10/20% | Cadência aprovada no laboratório (30/12); 15K.7.4E.2 aceita para prosseguimento, sem validação manual detalhada |
| Suspensão e fim das Ultimates | Matriz definitiva na seção da 15K.7.4E.3 | CA; **P: validação manual.** O usuário seguiu para a 15L sem registrar aprovação |

P, futuro, sem investigação agora: balanceamento global da progressão; sustentabilidade de construções só mágicas; físicas × mágicas × híbridas; diferença entre HP e Defesa; braceletes; habilidades em níveis altos; frequência das Ultimates em fases maiores; pendências gráficas do LibreWolf (bandeiras, tapete, números de dano); falhas ocasionais de carregamento do servidor da 8775.

## Atributos, Defesa e recuperação — 15K.7.1 (28/12/2026)
- **SUBSTITUÍDO pela 15K.7.1C:** o +3 de Defesa por ponto e as contas desta seção que dependem dele. O restante (poções, ausência de recuperação, Mana) segue vigente.
- DD (usuário): ponto manual HP +5, Ataque físico +1, Ataque mágico +1, **Defesa +3** (valor em teste). Nível automático inalterado (Defesa +1). CA: só o `step` em `AdventureAttributeMath`.
- DD: Poções de HP e Mana recuperam `Math.ceil(máximo efetivo × 0,30)`, limitadas ao máximo. CA: aplicado em `AdventureConsumables`; eram a única fonte de HP ou Mana fracionários.
- DD definitiva: **nenhuma recuperação automática de HP ou Mana entre fases** (chefe, recompensas, Resultados, Refúgio, Aion, portal, antessala). Só curam a capacidade ganha por nível ou ponto em HP, a poção tomada e outras fontes aprovadas. Comprar poção não a consome; equipar ou aprimorar não enche a capacidade. CA: já era assim.
- DD, Mana: inicial 50, magia custa 5, recarga 2,5 s; sem regeneração passiva, sem recuperação ordinária por abate, entre fases ou por troca de equipamento. Especialização mágica é progressiva: construção só mágica inviável nas primeiras fases é aceitável; não compensar com dano, custo ou Mana.
- CA (contas com funções reais; acima do nível 7 é projeção): no nível 7, tudo em Defesa rende 13% menos HP efetivo que tudo em HP (1% com 60 de cura); com +1 eram 31%, com +2 22%, com +4 4% (e 9% a mais com cura). Virada com 192–240 de HP. Mistura supera HP puro a partir do nível 10 (+30% no 30). Cota de malha vale 2,7 pontos. Dano mínimo não é risco. Recomendação: manter +3 e escalar o dano das próximas fases.
- CA: a lava e os espinhos passam pela Defesa; quedas não.
- P: validação manual do usuário.

## Auditoria da fórmula de Defesa — 15K.7.1B (28/12/2026)
- CA: `math.damage` é a mesma para Lyra e inimigos, físico e mágico; aceita K como terceiro argumento, sem uso hoje. Mudar o K global mexe no tempo de combate (Talos +51% de golpes com K 100/3).
- CA: o defeito original era de escala, não da forma da fórmula. O +3 equivale a dividir por três todas as outras fontes de Defesa.
- CA: com +1 por ponto **e** por nível sobra um só parâmetro; o preço é mais resistência automática (com K 100/3: +5% no nível 4, +10% no 7, +40% no 30, projeção).
- CA: eliminadas trocar só o K (facilita o início), subtrativa e híbrida (saturam em dano 1), exponencial e K por nível.
- CA: todo ataque de chefe entra como `projectile`, inclusive Martelo e Investida; só o encontrão é `contact`. Importa para as reduções da Guarda de ferro.
- Recomendação da auditoria, **decidida na 15K.7.1C**: a escala foi adotada; as tabelas de equipamento e a Guarda II/III abaixo foram substituídas por valores do usuário. Texto original: Defesa inicial 5, +1/+1, K 100/3 só para Lyra; Cota 3/4/5/6, Armadura de aço 4/5/6/7, Botas reforçadas 2/3/4/5, Grevas 3/4/5/6; Guarda de ferro 1/2/3 hoje e 2/3/5 na 15K.7.2. Na F1 é quase equivalente ao +3; ganha em uniformidade e aproxima as construções no longo prazo. Segunda opção: Defesa 6, K 40. Manter +3 também é seguro.

## Escala definitiva da Defesa — 15K.7.1C (28/12/2026)
- DD (usuário): Lyra tem Defesa inicial 5, +1 em **todo** nível e +1 por ponto (níveis a cada 2 ou 3 recusados). K = 100/3 para Lyra; K = 100 para inimigos e chefes. Defesa, HP e dano dos inimigos não mudam nem compensam a resistência extra.
- CA: uma fórmula, `AdventureAttributeMath.damage(bruto, defesa, k)`. `config.defenseConstant` 100 é o padrão; `config.playerDefenseConstant` 100/3 é passado só em `AdventureCombat.hurt`, único ponto do dano recebido. Nunca usar 33,33 truncado. Contato, projétil, área, armadilha e lava passam pela Defesa; queda e queimadura periódica não.
- DD, equipamentos (+0/+1/+2/+3): Cota de malha 2/3/4/5; Armadura de aço 3/4/5/6; Botas reforçadas Defesa 2/2/3/3 e Velocidade 3/4/4,5/6%; Grevas de aço Defesa 3/3/4/5 e Velocidade 5/6,25/7,5/8,75%. Os outros vinte não mudaram.
- DD, aprimoramento: nenhum atributo diminui e ao menos um aumenta por nível; com um atributo só, ele sobe sempre; híbridos podem manter um. Os menus mostram o atributo parado em cor neutra, sem sinal de melhora.
- CA: no nível 1 o dano recebido é idêntico ao da 15K.7.1 (13,04%). Sem equipamento nem pontos: Defesa 5/6/8/11/14/19/34 nos níveis 1/2/4/7/10/15/30; mitigação 19,35% no 4, 24,81% no 7, 50,50% no 30 (projeção).
- CA (simulação, não experiência humana): construções reais antes do chefe com +4 a +7% de HP efetivo; bot sem poção no perfil mínimo contra Talos 45% → 63%, Vesper 87% → 87%. Dano causado por Lyra idêntico em 164 cenários antes/depois.
- **M (usuário, 29/12): avaliada em runtime** ("a sensação de combate da F1 permaneceu bastante semelhante à anterior") e aprovada para continuidade.
- P, **sem aprovação**, discutir depois da conclusão da F1: **diferenciação mecânica entre HP e Defesa**. Ideias a estudar: penetração parcial, ataques que ignoram Defesa, danos periódicos próprios, danos proporcionais ao HP máximo, resistências específicas, recuo e estabilidade, interações com habilidades, propriedades especiais de equipamentos.

## Habilidades defensivas e de mobilidade — 15K.7.2 (29/12/2026)
Valores totais por nível, em `AdventureSkills` (`bonuses` para atributos, `traits` para propriedades mecânicas, lidas por `trait(scene, chave)`).
- DD, **Vitalidade** +10/+20/+30 HP. Adquirir ou evoluir preenche só a capacidade efetiva ganha, uma vez (40/120 → 50/130 → 60/140 → 70/150); nunca ressuscita. II: atordoamento comum −50%; III: sem atordoamento comum.
- CA, atordoamento comum: `atingido` = 0,3 s só impede o **movimento** (nunca impediu atacar). A resistência libera o movimento antes (0,15 s / 0 s) em `BMAdventureCombat.stunned`; `atingido` continua correndo, então rosto de dor, som e os 2,3 s de invulnerabilidade (0,3 + 2) não mudam. A trava do golpe de espada (`charStop`), quedas, eventos e a morte seguem iguais. O Mímico espelhado usa o mesmo critério.
- DD, **Guarda de ferro** +2/+3/+5 Defesa; II contato ×0,85; III contato ×0,75 e projétil hostil ×0,85. Um só multiplicador por golpe, antes da Defesa, com um único arredondamento. Lyra nível 1 com Guarda III: contato 40 → 23, projétil 40 → 26, outro 40 → 31, área 32 → 25, projétil 9 → 6.
- CA, **forma do golpe** (`form` em `AdventureCombat.hurt`), independente do nome da rotina, da natureza física/arcana e da causa da morte. *Contato:* corpo de comuns, elites, invocados, chefes e cópias; arrancada do Diabinho Elite; contra-ataque do Escudeiro Elite; Mímico; Investida; Cortejo; Rasante; Travessia. *Projétil:* disparos de inimigos, chefes e cópias, disparadores, energia dos espelhos; Flechas, Círculo da Condenação, Presas, Baralho, Grande Farsa. *Outro (só Defesa):* impacto do Ogro Elite, espinhos, lava, Martelo, Decreto, Julgamento, Cárcere, Falsa Profecia. Queda e queimadura seguem fora da Defesa. Golpe novo de chefe sem `form` no seu tipo é tratado como área.
- DD, **Passos ligeiros** +5/+10/+15% Velocidade; II lentidão de terreno −50%; III sem lentidão de terreno e Reflexos. `BMAdventureCombat.terrain(scene, multiplicador)` = 1 − (1 − m)(1 − resistência), só para m < 1; serve a terrenos futuros. Na lava (×0,25): 25% / 25% / 62,5% / 100%. Dano e cadência da lava não mudam.
- DD, **Reflexos:** +40 pontos percentuais de velocidade por 2 s após **ataque de inimigo ou chefe** que tire HP com Lyra viva; renova sem acumular. **15K.7.2.1 (usuário, 29/12) substitui** a ativação por qualquer perda de HP: na lava, o dano a cada 0,8 s mantinha o efeito para sempre. Elegíveis: comuns, elites, invocados, chefes e cópias, em contato, projétil ou área. Não elegíveis: lava, espinhos, quedas, disparadores e espelhos de puzzle, Mímico, efeitos periódicos (mesmo aplicados por inimigo) e fonte sem autor; elas não ativam, não renovam e não cancelam. Decide `BMAdventureDeathCause.hostile`, pela descrição da causa da morte (tipo `enemy` ou `boss`), nunca pela forma usada na Guarda. Inimigo futuro que atire precisa pôr `_bmDamageSource` no projétil. Estado `reflexes` do `AdventureStatusSystem` (relógio da simulação, para na pausa, conserva o tempo entre mapas da fase, ícone e contagem na HUD existente). Sai na morte, nos resultados do chefe, na troca de fase, no Refúgio e em Partida nova. Conta desde o golpe, não do fim do atordoamento.
- CA: não há teto nativo de velocidade, só o piso de 25%. Maior valor possível hoje: 190% (256,5 px/s) com Passos III, Reflexos, Botas do vento +3 e Colete de explorador +3; 150% sem Reflexos. No puzzle do Mímico ainda não concluído vale a velocidade certificada, sem Passos nem Reflexos.
- DD, menu de atributos: o atributo selecionado mostra o ganho de um ponto ("Vida máxima: 105 → 110 (+5)"); sem pontos, "Cada ponto: +5". `AdventureAttributePreview.gain` usa a composição real.
- CA, diagnóstico: Manto guardião Defesa 8 → 3 e Fortificação de `bmAdventureStatus=demo` 10 → 3. `bmAdventureSkills` aceita lista `id.nível` além de `demo` e `many`; esses parâmetros não gravam na memória real de Aion.
- M (usuário, 29/12): 15K.7.2 e 15K.7.2.1 validadas em runtime e aprovadas. P: controle físico.

## Lâmina flamejante: laboratório visual — 15K.7.3A (29/12/2026). APROVADA pelo usuário; integrada na 15K.7.3C (seção própria abaixo)
- **DD (usuário, 29/12) para a 15K.7.3C, substitui as recomendações abaixo onde divergirem:** níveis I e II = alternativa C (incandescência com brasas), moderada; III = B (chama com rastro), moderada; queimadura = D híbrida, moderada. **Vesper: só o verdadeiro mostra a queimadura**, inclusive durante ilusões e embaralhamento; reconhecê-lo assim é vantagem estratégica intencional da habilidade; não reproduzir nas cópias. Preservar imunidades e duração natural dos efeitos; remover a queimadura quando a Grande Farsa começar. Avaliar máscara pré-calculada da espada, para não depender de leitura de pixels no LibreWolf.
- CA: `flame-blade-lab.html/js` (só o laboratório) e `utils/AdventureFlameArt.js` (desenho reutilizável; desde a 15K.7.3C também carregado por `index.html`). Teste `tests/adventure/flame-blade-lab.test.js`. Nenhum arquivo do jogo foi alterado.
- Fato do código: a espada nativa **não gira**. Aparece inteira e parada por 0,25 s, presa à mão; só o passo de Lyra a desloca. Trava de movimento: 0,20 s. Qualquer arco é só desenho.
- Recursos usados: `assets/object.png` (432,191, 48×48 por direção; máscara do aço, empunhadura intocada) e, só nas técnicas de comparação, `assets/flame.png` (0,192). Chamas, brilho, brasas e luz são gerados em memória, uma vez, como `ImageBitmap` (desenhar a partir de canvas custava 18 vezes mais no Edge headless).
- Alternativas: I/II A metal, B brilho, C brasas, D rastro curto; III A aderente, B com rastro, C arco, D partículas, E híbrida; queimadura A base, B distribuídas, C brasas e brilho, D híbrida; três intensidades.
- Recomendação do laboratório (adotada pelo usuário): I/II = C, III = B, queimadura = D, todas moderadas. O arco (C e E) desenha fogo fora da hitbox.
- Vesper (recomendação do laboratório, **recusada**: espelhar o desenho nas cópias). Hoje o golpe da queimadura já o revela pelo número, clarão e som. Durante o Baralho ele é invulnerável; na Grande Farsa os efeitos já foram limpos.
- Simulados só no laboratório: Maestria (bloqueado/50%/livre, direção presa) e aplicações de 3 s, até 1/2/3, renovando a mais antiga. Sem dano periódico novo.
- Limitações: as folhas do morcego e do diabinho trazem a sombra no desenho (cortada da silhueta); a máscara depende de leitura de pixels, como as colisões. Material em `BlueMoon-comparacoes\15K.7.3A`.

## Lâmina flamejante — 15K.7.3C (29/12/2026). CA; APROVADA integralmente pelo usuário em 29/12
- DD (usuário): I 30%, até 1 aplicação; II 45%, até 2; III 60%, até 3. Total de uma aplicação, em 3 s, pulsos em 1, 2 e 3 s. Base = dano final do golpe, já com Defesa e modificadores, guardada na criação. `Math.round`, resto nos primeiros pulsos, sem dano mínimo. Só golpe de espada com dano incendeia.
- CA, no limite: a mais antiga dá lugar; a nova tem dano e 3 s próprios, mas herda o tempo até o próximo pulso da substituída. O dano restante da antiga se perde. Pulsos vencidos são cobrados antes da troca. Assim golpear sem parar (período real ~0,73 s) não anula a queimadura. Exemplo III (golpes de 50/100/150/200 em 0/0,7/1,4/2,1 s, pulsos 10/20/30/40): 1:10, 1,7:20, 2:10, 2,4:30, 2,7:20, 3:40...
- CA: os pulsos não reaplicam Fragilidade nem vínculo necrótico (já estão no golpe); Fragilidade posterior não aumenta queimadura existente. Queimadura de outra origem mantém a regra antiga.
- CA, desenho: `utils/AdventureFlames.js` (ligação ao jogo), `AdventureFlameArt.js` (gerador) e `AdventureFlameShapes.js` (máscara da espada e contornos pré-calculados por `tests/adventure/flame-shapes.js`; regenerar se `object.png` ou as folhas dos inimigos mudarem). Nenhuma leitura de pixels no jogo. Falha gráfica desliga só o fogo.
- DD (usuário, 29/12): o ícone de queimadura da habilidade não aparece sobre inimigos enquanto o fogo está ativo (cobria o rosto); volta se o fogo falhar.
- Vesper: só o verdadeiro mostra fogo, inclusive no Cortejo e no Baralho. No Baralho o dano é bloqueado, o tempo corre e nada fica acumulado. Pulso que leva a 0 inicia a Grande Farsa, que remove a queimadura. O jogo não explica a interação nos textos.
- Fato: escudeiros têm HP 1 e morrem no golpe; nunca queimam.
- Balanceamento (simulação, golpes contínuos): +8% / +23% / +44% de dano; com Maestria III + Lâmina III o tempo contra chefes cai para 57–58%. Na cadência máxima o nível I perde cerca de 70% da queimadura criada (uma só aplicação). O III antigo equivale ao I atual. Material em `BlueMoon-comparacoes\15K.7.3C`.

- DD (usuário, 29/12), aprovação final: manter percentuais, acúmulos e reaplicações; manter o verdadeiro Vesper identificável pelo fogo. O usuário observou que a queimadura costuma durar pouco após o embaralhamento, o que torna a vantagem pouco relevante: **não prolongar artificialmente**. Nenhum ajuste na combinação com a Maestria.

## Maestria da espada — 15K.7.3B (29/12/2026). CA; validada e aprovada integralmente pelo usuário (29/12)
- DD (usuário, 29/12): sem mudança adicional no escudeiro. Preservar a pequena diferença de orientação no fim do golpe original (imperceptível). A dependência da cadência em relação ao FPS fica para auditoria futura.
- DD (usuário): I +3 Ataque; II +6 e anda a 50% durante o golpe; III +9 e anda livre. Direção do golpe e orientação de Lyra fixas do início ao fim; depois ela responde ao comando atual. Totais por nível. Só na Aventura; sem a habilidade e no nível I nada muda.
- Fato do código (original): `porTeclasDirecionais` cria a espada, `charStop` 0,20 s trava Lyra, a espada vive 0,25 s. Nos últimos 0,05 s Lyra já anda e **pode virar** com a espada ainda na direção antiga. As recargas (`swCD`, `globalCD`, `spCD`) **não correm** durante a trava: o período real é 0,20 + 0,50 = 0,70 s (0,71 a 0,77 s medidos entre 144 e 30 FPS).
- CA: propriedade `swordMobility` (50/100) no catálogo; `BMAdventureCombat.swordMobility(pc)` devolve 0,5 / 1 enquanto existir a espada da própria Lyra, senão 0. `porTeclasDirecionais` multiplica a velocidade efetiva e não troca `direcao`; `Sprite.mover` anda durante `charStop` com as recargas congeladas (mesma cadência). O multiplicador vale os 0,25 s inteiros. Magia, atordoamento, quedas, passagem e apresentação de chefe travam como antes. Mesmo passo animado do caminhar.
- CA, Mímico: o reflexo acompanha o deslocamento feito durante o golpe (`MimicRuntime.capture`), na velocidade certificada × fração.
- Lâmina flamejante futura: a posição real está em `sword.x/y`, `_swordHand` e `_swordBlade` (`CollisionSystem.swordPose`), já corretas em movimento; não duplicar o cálculo.
- Medidas (60 FPS, 135 px/s): deslocamento por golpe 6,8 / 6,8 / 18 / 36 px; alcance à frente contra um ogro parado 37 / 37 / 50 / 67 px; 85 px com Passos III e Reflexos. Relatório e vídeos em `BlueMoon-comparacoes\15K.7.3B`.
- Balanceamento (robô, simulação): recuar golpeando já vencia ogro e diabinho sem sofrer dano **antes** da Maestria, na pausa entre golpes; o ganho nos chefes vem quase todo do Ataque. P: risco maior no escudeiro, que o deslocamento permite contornar.

## Especialização mágica — regras aprovadas em 29/12/2026 (15K.7.4A a 15K.7.4C). Concentração e Projétil perfurante integrados na 15K.7.4C (aprovada); Reserva e Sobrecarga na 15K.7.4D (aprovada); Convergência na 15K.7.4E.2 (ver a seção própria), antes NÃO
- DD (usuário), geral: Mana 50, custo 5, sem regeneração, sem recuperar entre fases nem por abate fora da Convergência; poções `Math.ceil`; construção mágica pura difícil no começo é aceitável.
- DD, Projétil perfurante: atravessa 1 / 2 / 3; bônus por inimigo já atravessado 0 / +10% / +20% (base 40, III: 40/48/56/64). Um direto por alvo por projétil; paredes bloqueiam.
- DD, Concentração: +3 / +6 / +9; II libera carga de 150%; III, também carga de 200% com explosão. Sempre 5 de Mana, paga só no disparo. Apertar inicia, soltar dispara na direção da soltura, movimento livre. Dano cancela (Vitalidade III impede); espada e consumível cancelam e agem; pausa congela; sem carga na recarga; sem botão novo. Sem carga desbloqueada, controle atual.
- DD, explosão: 100% do dano mágico normal, raio 48 px no impacto, respeita paredes, sem queimadura nem empurrão, sem dano extra no alvo direto da própria. Cada direto de carga máxima explode; no máximo uma explosão por alvo por conjuração; não encadeia; perfuração não a aumenta.
- DD, Reserva arcana: +10 / +20 / +30 preenchendo só o ganho (15/50 → 25/60 → 35/70); Sobrecarga II 15%, III 30% com Mana ≥ 75% do máximo efetivo antes de pagar; vale para normal, carga, explosão e Convergência.
- (SUBSTITUÍDA na 15K.7.4E.2, ver a seção própria) DD, Convergência: 10 s, Mana zero, recarga −50% e zerada, automática, primeiro disparo imediato, direção atual, movimento livre, sem espada nem carga; central 100% + dois laterais 60% a ±20°, cada um com trajetória e perfuração próprias, podendo os três acertar o mesmo alvo; sem explosão. Mana por abate só nela: comum 10%, elite 20% do máximo (`Math.ceil`); chefe, invocação e cópia 0.
- Fatos medidos (motor real): magia a cada 2,83 s (2,5 + trava de 0,3 que congela a recarga); na época, Convergência antiga 7 disparos em 10 s e a proposta 8 conjurações e 24 projéteis, iguais a 30/60/144 FPS.
- **Fato, impedimento:** `enemy.imune = 0.3` após cada golpe (`Scene.js`) faz só 1 dos 3 projéteis acertar o mesmo alvo e o tiro atravessar sem dano. A ordem da lista de inimigos também decide quem recebe o bônus de perfuração. `syncCapacity` hoje não preenche a Reserva (15/50 → 15/55).
- Fatos (simulação): F1 só com magia é impossível nas 200 seeds (precisa de 26 a 44 magias, há 10 a 14); no máximo 2 aquisições na F1; Ultimate não chega a 100 antes do chefe (máx. 77). Física causa 1,4 a 2,2 vezes o dano da mágica em alvo único com investimento igual. Convergência nova tira 31–35% de um chefe no nível 4.
- **DD (usuário, 29/12), decisões da 15K.7.4B:**
  - Carga assimétrica prioritária: 0,8 s e 2,2 s no total. Mega Man X só como referência de controle; manter a identidade do Blue Moon.
  - Projéteis e explosões da mesma conjuração ignoram entre si só os 0,3 s que ela mesma criou; imunidades reais, de outros golpes, de chefes e de bloqueio continuam.
  - Cancelada a carga, é preciso soltar e apertar de novo. Pausa, perda de foco e controle desconectado cancelam sem custo. Dano periódico não cancela; Vitalidade III preserva a carga. (Substitui "pausa congela".)
  - Explosão: 48 px até a borda da hitbox do inimigo, respeitando obstáculos sólidos.
  - Cópias de Vesper: atravessadas sem gastar perfuração, sem explosão e sem bônus. Reconhecer o verdadeiro pelo efeito de impacto é intencional.
  - Escudeiro elite imune para até projétil perfurante, sem dano, explosão ou bônus; Sobrecarga não vence; protege quem está atrás; os da Convergência são absorvidos um a um. Escudeiro comum como hoje.
  - (SUBSTITUÍDA na 15K.7.4E.2, ver a seção própria) Convergência: conjuração a cada 1,25 s, 8 conjurações e 24 projéteis em 10 s, automática, sem espada nem carga, movimento livre, aura.
  - Manter a cadência atual da magia comum; auditoria geral de recargas depois. **15K.7.5: rever a disponibilidade da Ultimate na F1** (preferência: uma ativação antes do chefe para quem explora bastante). Não mexer na geração de carga agora.
- CA (15K.7.4B, laboratório): F é a única configuração em que carga menor e máxima empatam em dano por segundo contra um alvo (41% e 40% do normal por segundo; sem carregar, 35%). Disparar ao soltar atrasa o tiro pelo tempo do toque mais um quadro (toque de 100 ms: 117 ms, contra 17 ms).
- **DD (usuário, 29/12, 15K.7.4C), aparência e som aprovados:** carga **E (biblioteca externa)**, paleta B, intensidade elaborada, projétil aderente 100/125/150%, explosão C híbrida em 0,35 s, hitbox 12/14/16 contra inimigos e sempre 12 contra paredes, sons do conjunto B. Substitui a recomendação D/moderada da 15K.7.4B.
- **DD (15K.7.4C), controle:** botão mantido na recarga começa a carregar quando ela acaba; carga cancelada exige soltar e apertar de novo.
- **DD (15K.7.4C), lava:** Lyra não carrega sobre lava que a fere, nem com Passos ligeiros III, Vitalidade III ou invulnerabilidade; entrar cancela na hora. Só as Botas de Lava liberam. A magia normal continua possível. Não vale para outros danos periódicos.
- **DD (15K.7.4C), sem Mana:** som discreto e pulso avermelhado de 0,25 s na barra, uma vez por tentativa; sem texto, carga, recarga ou custo.
- **DD (usuário, adendo de 29/12), redução de recarga:** encurta os dois estágios da carga na mesma proporção da recarga (tempo = base × fator), **sem mínimo próprio**; vale o fator do início da carga até o fim dela.
- CA, fator único: `BMAdventureCombat.magicPace(scene)` = 1 − redução (soma em pontos percentuais, teto global de 75% em `AdventureAttributeMath`); `magicCooldown` e a carga usam o mesmo. Desde a 15K.7.4E.2 não há mais fator de Ultimate aqui: a Convergência só usa o resultado.
- Fato: a única fonte natural de redução é o Bracelete de concentração, 5 / 6,25 / 7,5 / 8,75%. Na F1 sai +0 (5%); +3 só com Aion, depois do chefe. O Bracelete do mago ainda rende mais dano por segundo.
- CA (simulação, 15K.7.4C, nível 4, alvos parados, só magia): dano por segundo num alvo, normal 16,4, menor 18,5, máxima 18,6 (espada 88); em quatro alinhados com Perfuração III, 85 / 98 / 126; em grupo de nove, 65 / 75 / 167 (espada 98). Por Mana, a máxima rende 2 vezes a normal num alvo e 4,5 no grupo. Nada foi rebalanceado.
- CA (15K.7.4D), Sobrecarga: decidida uma vez na conjuração, com a Mana antes de pagar; o disparo e as explosões guardam o fator e o Ataque mágico daquele instante. Ordem: Ataque × Sobrecarga × carga × (1 + Perfuração); a explosão leva só Ataque × Sobrecarga. Carregar não reserva o bônus: vale a Mana da soltura.
- CA (15K.7.4D), HUD: traço nos 75% da barra de Mana e borda clara enquanto ativa; sem som, texto ou efeito novo no projétil. Aprovada pelo usuário em 29/12/2026.
- Fatos: (até a 15K.7.4D) Mana não recebia pontos; **substituído pela progressão da 15K.7.4E.1B, abaixo**. Aumentar o máximo por equipamento pode desligar a Sobrecarga (60/80 sim, 60/90 não). No III, 5 dos 16 disparos da barra têm bônus; Poção cedo leva a 9.
- CA (simulação, 15K.7.4D): Reserva III dá +72% de dano por barra, quase tudo pela Mana. Concentração III + Reserva III vence com uma barra, a 80% de acerto no nível 4, 69% (Talos) e 94% (Vesper); com as duas aquisições possíveis na F1, 0%. Só em fila ou agrupados a magia passa a espada. O Bracelete do mago amplia a vantagem sobre o de concentração.
- (RESOLVIDA na 15K.7.4E.2: mantida, avaliada por salva) P (15K.7.4E): na Convergência a Mana não cai, então a Sobrecarga fica permanente se ativada com 75% (+30% nos 24 projéteis); abates religam. Alternativas no relatório da 15K.7.4D; recomendação: manter e medir no laboratório.
- Fatos (15K.7.4E.1, simulação; não são decisões): regra aprovada dá 8 salvas e 24 projéteis a 30/60/144 FPS; uma Ultimate no nível 4 sem habilidade tira 37% de Talos e 29% de Vesper; devolve cerca de 14 de 50 de Mana (28%) por sala natural da F1 (corrigido na 15K.7.4E.1A: os "19 de 65" usavam a Reserva III antiga, +15); para os lados o tiro nasce 9 px acima dos pés. P (usuário): aura, paleta, projétil, sons, cadência afetada ou não pela redução de recarga, atordoamento, quais abates contam.
- Fatos (15K.7.4E.1A, cálculo e simulação; **decidido depois pelo usuário: modelo A, abaixo**): Mana sem pontos é escolha de projeto (falta `step`), não limite técnico; não preencher ganhos de capacidade desligaria a Sobrecarga ao evoluir; em nenhum dos oito modelos testados a F1 se conclui só com magia (0 de 600); a devolução de 10%/20% da Convergência fica perto de 29% da barra em qualquer modelo; com Mana crescente, o Bracelete do mago vence o de concentração também por barra. Proposta: +2 de Mana máxima por ponto manual em Ataque mágico, preenchendo a diferença; segunda opção, também +1 por nível. P (usuário): modelo, preenchimento, exibição na tela de atributos.

### Progressão de Mana (15K.7.4E.1B, 29/12/2026) — implementação aprovada pelo usuário em 29/12/2026
- DD: Mana máxima = 50 + 2 × pontos manuais em Ataque mágico + bônus diretos de Mana de equipamentos, habilidades e efeitos. Só ponto manual conta: nível, item e habilidade de Ataque mágico não dão Mana. Sem teto novo, sem atributo distribuível novo.
- DD: os 2 pontos vêm preenchidos ao confirmar (20/50 + 1 → 22/52; + 10 → 40/70). Selecionar, prever, cancelar, recalcular, menu, mapa, fase, Refúgio, loja, equipar e aprimorar não recuperam nada.
- DD: o menu mostra os dois ganhos. CA: "Ataque mágico: 27 → 28 (+1)" e "Mana máxima: 50 → 52 (+2)"; sem pontos, "Cada ponto concede: +1 Ataque mágico e +2 Mana máxima".
- CA: repor os pontos de teste (só no modo demonstrativo) descarta o excesso, e reinvestir não preenche outra vez. Investir nunca desliga a Sobrecarga.
- Fatos (motor real): 0/3/5/10/14/20 pontos → 10/11/12/14/15/18 conjurações, e sempre 6 a mais com Reserva III; disparos fortes 5/5/5/6/6/7. Dano por disparo idêntico ao anterior (180 comparados).

### Convergência, revisão da cadência (15K.7.4E.1C, laboratório) — DD do usuário em 29/12/2026; laboratório aprovado em 30/12 e regra integrada na 15K.7.4E.2, abaixo
- Motivo: 1,25 s não parece excepcional; deve ser bem mais rápida e poderosa.
- DD: três projéteis com **100% cada** (sai a redução de 60% dos laterais); não reduzir dano para compensar cadência. Mantidos: ±20°, 10 s, automática, direção controlada por quem joga, movimento livre, sem custo, espada e carga desativadas, Perfuração compatível, Sobrecarga por salva, 10%/20% de Mana por abate, disparos durante atordoamento, um só evento sonoro de disparo por salva (som original do conjunto A mantido até a avaliação).
- DD, visual: Aura F híbrida, intensidade moderada, Paleta G turquesa, Projétil F híbrido, laterais menores e de rastro curto, conjunto sonoro A cristalino, som contínuo desligado.
- DD, cadência: `recargaConvergencia = recargaMagicaConvencionalEfetiva * (1 - reducaoEspecificaConvergencia)`. O teto global vale na convencional; nada é aplicado duas vezes. **Redução final: 85% (DD, 30/12).**
- A testar no laboratório: 1,25 (referência), 1,00, 0,80, 0,625, 0,50, 0,40, 0,375, 0,35 e 0,25 s, e uma alternativa progressiva; atenção a 80% e 85% (0,50 e 0,375 s sobre 2,5 s). Investigar os 0,3 s de invulnerabilidade dos inimigos. Preferência: preservar a sensação de poder; se faltar equilíbrio, olhar também frequência e carga da Ultimate, sem presumir corte de dano.
- Fatos (15K.7.4E.1C, simulação; **não são decisões, nenhuma cadência aprovada**): presets A a K (50% a 92%), quatro progressivas e a histórica (1,25 s, 100/60/60). Com os 0,3 s de invulnerabilidade atuais, o dano cresce até cerca de 0,325 s e cai abaixo disso (0,25 s < 0,375 s); com Lyra avançando, há perda já a 0,525 s. No nível 4, uma Ultimate derrota Talos a partir de 0,625 s **de perto** (até 80 px, três acertos por salva); a 110 px ou mais só o central acerta e 0,375 s tira 58%. Vesper depende da mira e da distância. A Ultimate nunca derrota o escudeiro elite. Em 400 partidas da F1 a carga máxima antes do chefe foi 77. Som original: 0,55 s, sem saturar até 0,20 s.
- Sugestões do agente, P (usuário): fixa 0,375 s (85%); progressiva D (0,50 → 0,375 → 0,25 s); exceção em que salvas da mesma Ultimate não se bloqueiam (modelo B do laboratório), preservando as imunidades de mecânica; manter o som.

### Convergência arcana definitiva e ciclo de vida das Ultimates (15K.7.4E.2, 30/12/2026) — DD do usuário; CA; aceita em 30/12 para prosseguimento, sem validação manual detalhada
- Substitui a Convergência antiga (magia comum sem Mana e com −50% de recarga), que não existe mais no jogo.
- 10 s; intervalo = recarga mágica efetiva × 0,15 (0,375 s sem redução), lido a cada salva; teto de 75% só na recarga convencional; sem intervalo mínimo; a recarga convencional não muda. Primeira salva na hora, nenhuma aos 10 s: 27 salvas/81 projéteis; 5% 29/87; 8,75% 30/90; 10% 30/90; 20% 34/102; 30% 39/117; 50% 54/162; 75% 107/321.
- Três projéteis a 100%, a ±20°, na direção de Lyra naquele momento, também parada; sem mira automática. Sem Mana. Espada, magia comum e carga desativadas; movimento normal; atordoamento não interrompe. Ao ativar, a carga some sem gasto; ao acabar, magia pronta na hora e botão mantido exige novo acionamento.
- Invulnerabilidade, modelo B: só as salvas da mesma ativação não se bloqueiam; imunidade de outra fonte, chefe, escudo e remontagem continuam. Um projétil nunca acerta o mesmo alvo duas vezes. Perfuração por projétil; Sobrecarga decidida por salva, sem efeito retroativo; Concentração só com o bônus passivo de ataque.
- Escudeiro elite para qualquer projétil; o usuário aceita que a Convergência possa ser inútil contra ele.
- Mana por abate de Lyra durante a Ultimate: `Math.ceil` de 10% (comum) e 20% (elite) do máximo; chefe, invocado, cópia, mímico e morte alheia 0; desde a 15K.7.4E.3, projétil da Convergência que mata depois do fim também devolve (ver abaixo).
- Aparência aprovada: aura F moderada, paleta G turquesa, projétil F com laterais menores, impacto em estrela; sons do conjunto A, salva original, um evento por salva.
- **Ciclo de vida, as três:** troca de mapa na mesma fase: Convergência e Ruptura continuam, congeladas na passagem; Erupção é cancelada. Queda não fatal em buraco ou abismo: tempo, barra e salvas param, a aura some, a Ruptura fica sem efeito e nada pode ser ativado; na volta continua sem salva extra. Erupção já lançada segue e acerta durante a queda. Projéteis no ar não são apagados. Queda fatal, morte e reinício encerram e zeram.
- **Fim da fase (Resultados):** Ultimate ativa encerra e a barra zera; carga guardada sem uso fica igual (65 → 65, 100 → 100). Sem recuperar HP nem Mana.
- Causa corrigida: o código consultava `scene.pc.falling`, que nunca existiu; antes desta etapa as Ultimates gastavam tempo e podiam ser ativadas durante a queda.
- (SUBSTITUÍDO na 15K.7.4E.3) Quebra-cabeça com combate isolado encerrava a Ultimate; na conversa de chefe o tempo corria.
- **DD, economia da carga: sem mudança** (inimigos 3/8, chefe 25). Zero cargas na F1 é aceito; rever com várias fases. O desbloqueio definitivo por vitória não foi implementado.
- **DD, "Balthor, o Dragão Dorminhoco" (implementado na 15L.2C, 30/12):** (conceito completo em 13) ao escorregar da pirâmide, Lyra usa a pose de dano e o som de queda, sem dano real e sem Reflexos; a duração da Ultimate continua correndo, os disparos ficam suspensos enquanto ela está sem controle, sem acúmulo, e a Ultimate pode acabar ali (diferente de buraco e abismo); se sobrar tempo, continua quando o controle volta. O escorrega acontece quando a janela de vulnerabilidade fecha e não é queda comum, diálogo nem troca de mapa: é uma mecânica de combate própria, exceção à matriz abaixo. Usar estado mecânico explícito, nunca a pose ou o som. A Convergência mantém a espada desativada, então Lyra não dissipa as torres; e não vence a imunidade de Balthor com a pirâmide fechada.

### Suspensão das Ultimates e Mana tardia (15K.7.4E.3, 30/12/2026) — DD do usuário; CA; P: validação manual
- Matriz definitiva (Convergência / Ruptura / Erupção). Congelar = tempo, barra e espera da próxima salva param, sem efeito, disparo nem nova ativação; na volta continua de onde parou, sem salva extra e sem repetir animação ou som.

| Situação | Convergência | Ruptura | Erupção |
| --- | --- | --- | --- |
| Pausa ou perda de foco | congela | congela | congela |
| Troca de mapa na mesma fase | congela | congela | cancelada |
| Queda não fatal | congela | congela | a já lançada segue e acerta |
| Quebra-cabeça com combate isolado | congela; projéteis de fora não entram | congela; velocidade normal lá dentro | cancelada, como antes |
| Diálogo obrigatório (apresentação e fala final de chefe) | congela | congela | a já lançada segue, como antes |
| Atordoamento, empurrão, dano comum | continua disparando | continua | continua |
| Morte, queda fatal, nova Partida | encerra e zera | encerra e zera | encerra e zera |
| Fim da fase | ativa encerra e zera; carga guardada fica | igual | igual |

- Combate isolado, lista fechada: caixas (Sokoban), labirinto de canto e de passagem, mímico, disparadores de canto e a passagem de disparadores N1. Não isolam: espelhos, barreiras, espinhos, lava, alavanca, chave e porta, abismo, sala escura, arenas e passagem de disparadores N2+. Concluir o quebra-cabeça desfaz o isolamento e a Ultimate volta na hora.
- Dentro do isolamento Lyra tem espada e magia nativas; ao sair, a carga em curso some sem gasto e botão mantido exige novo acionamento.
- Erupção em diálogo: a decisão do usuário cobre as Ultimates contínuas; o "segue" é comportamento anterior preservado, não decisão nova.
- Motivos simultâneos: só volta quando todos acabam. Atordoamento e empurrão nunca suspendem.
- **Mana tardia:** projétil da Convergência que mata depois do fim devolve 10% (comum) ou 20% (elite), uma vez por inimigo, até o máximo; mesmas exclusões. Só a origem do projétil conta: magia comum (anterior ou posterior), espada e queimadura não devolvem depois do fim. Morte, fim da fase e nova Partida anulam os projéteis pendentes.
- Sala de espelhos, sem mudança: não é isolada; os três projéteis seguem retos, refletem pela regra nativa sem se multiplicar, os receptores só aceitam a magia das gárgulas, e espelho só gira com a espada (desativada durante a Convergência).

## Reformulação das habilidades — DD (usuário, 28/12/2026); Vitalidade, Guarda e Passos na 15K.7.2, Maestria na 15K.7.3B e Lâmina na 15K.7.3C; as demais NÃO
Valores por nível são totais daquele nível; benefícios anteriores permanecem, salvo versão superior.
- **Maestria da espada:** +3 / +6 / +9 Ataque físico; II anda a 50% da velocidade durante o ataque; III anda livre. A direção do golpe fica fixa desde o início.
- (SUBSTITUÍDA em 29/12, ver "Especialização mágica") **Reserva arcana:** +10 / +20 / +30 Mana, preenchendo a capacidade ganha; II Poções de Mana recuperam 40%; III Sobrecarga arcana: +30% de dano mágico com pelo menos 75% da Mana máxima, verificada antes do consumo e compatível com Convergência Arcana. Não reduz o custo da magia.
- (SUBSTITUÍDA em 29/12) **Concentração:** +3 / +6 / +9 Ataque mágico; II +25% de velocidade do projétil; III −20% de recarga da magia.
- (SUBSTITUÍDA em 29/12) **Projétil perfurante:** atravessa 1 / 2 / 3 inimigos; III +15% de dano a cada alvo atravessado.
- **Lâmina flamejante (feita na 15K.7.3C):** queimadura de 30% / 45% / 60% do dano em 3 s, até 1 / 2 / 3 aplicações independentes; no limite, renova a mais antiga sem adiar o próximo pulso; usa o dano efetivo do golpe, sem nova Defesa.
- (SUBSTITUÍDA em 29/12) **Convergência Arcana:** mantém 10 s, magias gratuitas e −50% de recarga. Futuro: Mana por abate de Lyra durante a Ultimate, exclusiva dela; valores **propostos** comum 5, elite 10, chefe 25, invocação 0. Integração em etapa própria.

## Magia sobre água profunda e abismo — 15M.1D.2B (01/01/2027, sem avaliação manual)
- Regra (usuário): magia convencional de Lyra e equivalente inimiga atravessa água profunda e abismo, como já fazia nos buracos; parede e peça maciça barram; pés, investidas e espada iguais.
- Causa: os dois usavam o tipo 14, que também é a base das peças maciças (salões de chefe, antessala, volumes). Não liberar o 14.
- Implementação: tipo 15, `CollisionSystem.OPEN_GAP`; `fliesOverGap` aceita só `modelo:"fireball"` e exclui disparador de puzzle (`hostileProjectileLab`). Tema futuro: usar a célula 15. Sólido para andar como todo tipo ≥ 6. `BMAdventureEruption.clearLine` (explosão da magia carregada e Erupção) e o perfil `projectile` de `AdventureNavigation` seguem a mesma lista.
- Continuam parando no vão: rocha, tiros de chefe (`boss`), energia dos espelhos, disparadores de puzzle. Nenhum inimigo comum da Aventura atira hoje; a regra inimiga foi verificada com tiro dirigido.
- CA: `open-gap.test.js`; seed 46 no Edge headless, disparo pelo comando: 54 de 54 tiros acertaram do outro lado de vãos, 0 de 48 através de parede. O Tradicional nunca cria célula 15.
- Necromante, só diagnóstico: na Aventura não há teste de distância (`bmEnemyShouldAct` → `BMAdventureNecromancer.canAct`). "Ativo" é invocação de verdade: caveiras aos 2 s e aos 6,3 s da chegada, a 9–11 células, no máximo duas; com Lyra parada 30 s nenhuma a perseguiu nem houve dano. Igual na Fortaleza. **DD (usuário, 01/01/2027): intencional**, ver abaixo.

## Decisões consolidadas (DD, usuário, 01/01/2027; não reabrir sem evidência nova)
- Necromantes comuns e de elite invocam a qualquer distância de Lyra, respeitando o limite de invocações. É intencional.
- Segurança de chegada e provocação dos inimigos ficam como estão.
- Cada ataque inimigo interage com o terreno conforme a própria natureza.
- Água rasa não tem penalidade mecânica.

## Raros e escala da F2 — 15M.3 (01/01/2027) e 15M.3.1
- DD (usuário): 20 raros, 12 convencionais e 8 com penalidade (catálogo de 44). Penalidade constante em todos os aprimoramentos e cumulativa; só o benefício cresce. Ataque mágico de equipamento não altera a Mana máxima. Efeitos especiais ficam para épicos e lendários, do segundo ato em diante.
- Recarga negativa vale: −15% dá recarga 15% maior, inclusive na carga de Concentração. O teto positivo de 75% continua.
- Referência de velocidade por conjunto (design, não é limite no código): comum 20%, incomum 35%, raro 40%, épico 50%, lendário 60%.
- Ícones: os da categoria, já existentes.
- **F2 sobre a F1 (DD do usuário, 15M.3.1; substitui a escala da 15M.3)**, uma vez, em `AdventureCampaign.growthOf`: comuns e elites HP +35%, dano +35%, Defesa +10%, XP +20%, ouro +25%, dois pontos por mapa, até dois elites em mapas opcionais distintos. Chefes: HP +60%, dano +75%, Defesa +40% (a da recuperação também), XP 1.250, ouro 50–70. Velocidade, tempos e HP do escudeiro iguais. Escala anterior: +25/+20/0 e +20/+15/0. P: avaliação manual.
- Especial do Vesper (Grande Farsa), diagnóstico: recebia a escala uma vez, sem omissão. São 228 orbes de 9 de dano bruto em 6,7 s, com 2 s de invulnerabilidade entre acertos. Em Lyra nível 9, D2, sem equipamento: F1 6; F2 7 → 11 por acerto.
- Entre fases atravessam nível, pontos, HP, Mana, equipamentos, habilidades, Ultimate com carga, ouro, poções e históricos. Terminam recargas, atordoamento, queimadura, invulnerabilidade, magia carregada, chaves e Ultimate ativa (barra a zero). CA: `phase-continuity.test.js`.
- CA, nível sem contar arenas. Todos os inimigos dos mapas (5 seeds): chegada à F2 entre 7 e 9, fim da F2 entre 11 e 14. Só o caminho principal (6 seeds): 6 a 7 e 10 a 11. Alvos: 6–7 e 9–11. Não recalibrado.

## Slime — 15N e 15N.1 (01/01/2027, sem commit; 15N.1 sem avaliação manual)
- DD (usuário): da F2 em diante, em qualquer tema, custo 6, até dois progenitores por mapa (arena incluída). Filhos não ocupam orçamento nem limite. Variante `slime-gosma`: elite na F3–F4, comum da F5 em diante, com a mesma cor e os mesmos números.
- Base (HP/Defesa/contato/XP): comum 80/5/18/60; filho 25/0/18; elite 160/8/27/120; filho da elite 50/0/27. Gosma 20 para os três. Na F2, D1: 108/6/24/72, filhos 34/0/24; elite 216/9/36, filhos 68/0/36, gosma 27. Filho nunca perde dano.
- **Salto cardeal (DD do usuário após avaliar a 15N, 15N.1):** um eixo por salto, no máximo uma célula (32 px), na perseguição e no passivo. Com Lyra na diagonal, começa pelo lado mais longo e troca quando o outro o supera em mais de uma célula; caminho em L livre vai direto, senão contorna célula a célula pelo campo de distâncias. Sem deslocamento válido (menos de meia célula), salta parado, virado para Lyra. Vale para comum, elite e filhos (`AdventureEnemyNavigation.hop`). O slime deixou de ser empurrado pela separação de multidão, que o moveria na diagonal.
- Só anda aos saltos: repouso, preparação, salto, aterrissagem com recuperação. Direção fixada na preparação; nada a corrige no ar. Altura é só desenho: terreno, barreira e vão valem como para qualquer terrestre. Fere em todos os estados; sem invulnerabilidade.
- Passivo: um salto de uma célula por vez, até três células da origem, nunca para dentro do alcance de provocação de Lyra, portal, arena por ativar, espinho ou outro inimigo. Sorteio próprio, por seed, mapa e inimigo.
- Divisão de 0,4 s: o progenitor não dá nada e a família segue viva para portais, barreiras e arena. O golpe que o matou (mesmo projétil ou explosão) nunca fere os filhos, que ainda nascem com 0,3 s de carência. Sem espaço, nascem dentro do lugar que o progenitor ocupava.
- Família: XP e carga calculados uma vez no progenitor e repartidos (o ímpar fica com o primeiro filho); uma eliminação, um efeito de derrota e um sorteio material no último, onde ele caiu, pela classificação do progenitor. Não são invocações.
- Gosma: sai na direção cardeal do salto, também no salto parado; física, reta, 180 px/s, 128 ou 96 px, uma por salto agressivo. Passa por água, abismo e buraco; para em parede, pilar, barreira e no lugar isolado de um puzzle. Exceção só dela (`fliesOverGap`).
- Escolhas de implementação, não pedidas: custo 12 da variante no orçamento, como as outras (cerca do dobro); gosma não recebe o 1,5 do elite; quando não há chão à frente, salta (e a variante dispara) no lugar. Primeira visita (DD, 15N.1): mesmos saltos inteiros com metade da frequência, o que dá 50% da velocidade média; antes o alcance é que caía pela metade.
- Nenhum sistema atual atordoa ou empurra inimigos comuns; o slime respeita `charStop` e `atingido` se vierem a existir (testado por campo).
- Sons da biblioteca local: `Jump1` (salto), `Evasion1` (aterrissagem), `Poison` (divisão), `Water1` (gosma). P: volumes de ouvido.
- **Grande Farsa (DD, 15N): dano-base do orbe 9 → 18**, na origem. Lyra nível 9, D2, sem equipamento: F1 6 → 13; F2 11 → 23 por acerto. Nada mais do Vesper mudou.
