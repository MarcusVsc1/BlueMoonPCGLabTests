# Combate, progressão, interface e áudio

## Decisões
- Aventura sem dash; Defesa apenas física. Atributos HP, Mana, Ataque, Destreza, Velocidade, Defesa; variância de dano ±15%. Equipamentos Tronco, Botas, Bracelete, Espada.
- Habilidades: oferta de três, níveis 1–3, aquisição e evolução pelo seletor existente. O grafo de proximidade e o balanceamento de afinidades ficam para etapa futura. XP por inimigos e puzzles de raciocínio. Evitar escolhas simultâneas excessivas. Distribuição em puzzles: ver 03.
- Ultimate desbloqueado após primeira partida; escolha de 1 entre 3 no início; carga por inimigos (exceto summons) e puzzles, não por tempo. Barra vertical à esquerda do portrait transparente. Não resetar entre mapas da mesma fase; encerrar e esvaziar ao finalizar fase se habilidade baseada na barra estiver ativa. Sem contador redundante.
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
- DD: drop exclusivo por morte definitiva. Comum: coração de HP (18%; variante comum 28%), dinheiro 40%, resto nada; sem coração de Mana. Elite: dinheiro 80%, Poção de HP 10%, Poção de Mana 10%. Valores F1 comum 1–3, elite 5–10; limites × 1,25^(F−1) arredondados; chances não escalam.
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
- Por nível: HP +5, ataque/mágico/defesa +1, e 3 pontos (HP +5 ou +1 nos outros três). Mana, velocidade, Destreza e recarga não crescem.
- Dano = base × U[0,85;1,15] / (1+defesa/100), arredondado, mín. 1. Espada: 0,5/(Destreza/100) s; imunidade do inimigo 0,3 s satura Destreza em ~167. Magia: 2,5 s × (1−recarga), custo 5.
- Atenção para o catálogo: `AdventureEquipment` supõe os quatro slots preenchidos (`project`/`compare` falham com slot vazio); com ataque baixo de espada, 15% some no arredondamento.
- Lacunas: XP/energia de puzzle sem chamador (`claimPuzzleReward`); só a fase 1 é gerada; jogo pelo menu = D1 sem elites; `percentBonuses` sem uso.

## Catálogo básico — 15E.3C (24/12/2026)
- Implementado em `model/AdventureEquipment.js`: 24 comuns/incomuns (`catalog`, `get(id,nivel)`), valores +0..+3 escritos (100/115/130/145%; inteiros arredondados, percentuais mantêm decimais), `rarities` (cinco). Base natural nova em `AdventureAttributeMath`. Lyra começa só com `sword-iron`; `snapshot` devolve apenas slots ocupados. Os valores de nível 1 da auditoria acima estão superados.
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
