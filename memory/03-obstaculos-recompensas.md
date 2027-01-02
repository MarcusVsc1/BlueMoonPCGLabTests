# Obstáculos e recompensas

## Design
- DD: lava irregular pode restringir caminho sem impedir passagem ou bloquear rota opcional. Sem bota: dano e lentidão. Bota anti-lava como equipamento; o planejamento prefere apresentar a lava antes da bota e, quando aplicável, deixá-la próxima no grafo; pode vir de puzzle. Ver diretriz de 24/12 abaixo. Fases focadas em lava podem não oferecer bota. VM: overlay de borda transparente sobre lava.png.
- DD: alavanca e todos os elementos associados no mesmo mapa; evitar backtracking obrigatório. Acionamento por espada, veto de ocupação, persistência na revisita.
- DD: chave/porta obrigatória ou opcional conforme plano; verificar dependências, alternativas e ausência de bypass. Não exigir habilidade aleatória incontornável.
- DD (usuário, 15K.5.1): chaves são exclusivas da fase em que foram obtidas; valem entre mapas, revisitas, arena do chefe e pós-vitória, e somem ao concluir a fase, sem compensação nem mensagem. CA: `Inventory.dropKeys`, chamado uma vez em `AdventureBossRuntime.results` (portão de saída da arena, antes da tela) e na troca de fase de `AdventurePhases.swap`, para fases sem chefe.

## Contrato 14F.3D (CA local)
- Família define momento da entrega; tipo define adaptador. Espinhos/maze de canto: montagem imediata. Sokoban/espelhos/mímico: resolução nativa. Não criar evento artificial de conclusão por contato com centro.
- Chave adquirida pela coleta nativa, bota ao equipar, alavanca no primeiro acionamento válido. Disponibilidade não é aquisição; revisita não duplica. Recompensa substituta não deve deixar coração intermediário.
- Âncora certificada dentro da reserva, sem passagem bloqueada, fallback interior estável; mecanismos preservam âncora própria.
- Histórico: lote atômico, idempotência, consultas imutáveis e serializáveis, candidatos recusados apenas em diagnóstico. `bmAdventureRewards()` no console; sem tela própria.
- Sokoban: som, dissipação 1 s, partículas/brilho, prévia fade e entrega 1,5 s (CA, percepção pendente).
- Histórico: na 14F.3D as poções HP/Mana eram testadas apenas por fixture dirigida. A seleção procedural passou a produzir poções na 14F.4C.

## Seleção natural 14F.4B (CA local)
- A primeira fase padrão com antessala reutiliza a política de famílias de obstáculos, os puzzles já planejados e seus certificados. A associação mantém o orçamento nativo e substitui a única recompensa principal; labirinto de passagem e mapa de entrada não são fontes.
- Prioriza conjuntos com chave obrigatória e fontes de nível mais baixo; rejeita dependência de saída ligada a fonte acima de N2. Reconsidera combinações no limite de busca e usa a política anterior como alternativa quando não há associação aceita.
- Chave, alavanca local e lava podem coexistir quando os mapas das famílias permanecem separados e as provas conjunta e de dependências passam. As botas seguem a exposição prévia à lava na produção e registram aquisição ao equipar. Permanecem os modos dirigidos e os ciclos de entrega da 14F.3D.

## Ancoragem e apresentação 14F.4B.1 (CA local)
- Chaves, botas e mecanismos usam o contrato espacial comum: centro do piso dissolvido no Sokoban, centro óptico nos espelhos, ponto de entrega nativo no mímico e objetivo no labirinto de canto. Espinhos vinculam a alavanca ao centro certificado, sem fallback para piso seguro externo.
- Espada continua necessária. A única restrição de acionamento nos espinhos é o contato físico da lâmina nativa com os pixels visíveis da alavanca; não há exigência de célula central, zona de coleta ou pés sobre espinho. Disponibilidade continua distinta da primeira aquisição.
- Sokoban: prévia da recompensa efetiva e entrega aos 1,5 s. Espelhos: som e animação óptica antes da entrega aos 0,8 s. Mímico: fade nativo de 0,35 s para a recompensa funcional. Sem coração intermediário.

## Revisão 14F.4B.1R1
- A drenagem dos espinhos usa a camada normal dos objetos, acima da armadilha e uma única vez. No empate do eixo Y, mecanismos e chaves dos espinhos são desenhados à frente de Lyra.
- Histórico superado (22/12): a primeira versão R1 condicionava o acionamento a uma zona de células centrais e, havendo espinhos nela, aos pés sobre um espinho. Essas regras 1 e 2 nunca foram solicitadas e foram removidas por decisão explícita do usuário. Para espinhos, a alavanca é acionada por qualquer golpe cuja lâmina nativa encoste nos pixels visíveis, inclusive de célula vizinha; golpe fora do alcance físico é recusado. Golpe recusado não consome o intervalo do mecanismo; sucesso aplica 0,6 s.
- Centralização: `desenharAlavanca` desenha o quadro 24×24 em `(-12, -12)` relativo ao sprite e `CollisionSystem.leverRects` usa `(s.x-12, s.y-12)` com fallback em `(s.x, s.y)`, alinhando sprite e hitbox mesmo com sprites 32×32. Cache-busters `bmLeverCenter=1`. Ver `C:\sokoban\BlueMoon_Aventura_14F4B1R1_retificacao_relatorio.json`.

## Casos críticos
- 113 natural: alavanca do Sokoban `(25,9) → (26,18)`, chave dos espelhos `(22,16) → (9,16)`. 55 natural: drenagem `(14,8) → (9,10)`. Coordenadas em células; ambas as seeds mantiveram os vínculos.
- 2019 `reward-local-spikes`: Mapa 2 (índice 1), célula (10,13), 12 buracos iniciais, alavanca desde montagem. Âncora antiga (2,11) rejeitada. Travessia não aciona.
- 2019 `local`: Mapa 2 espinhos/coração; Mapa 3 (índice 2), célula (4,18), seis buracos iniciais. Alavanca convencional visível mesmo com y igual ao de Lyra.
- 2024 `reward-lever`: Mapa 6 (índice 5), célula **(12,15)** na 14F.4B.1, em vez de (19,15). Disponível desde montagem; exige espada com contato físico na alavanca, sem concluir o puzzle ao chegar. Chave do Sokoban índice 6.
- 2002: Sokoban/chave e mímico/bota; conferir âncora, revisita e entrega nativa. Índices do relatório devem ser distinguidos dos números exibidos.

## Distribuição material 14F.4C — 22/12/2026
- DD: uma recompensa primária por puzzle. Sorteio uniforme determinístico entre poções de HP/Mana e, em espinhos N1/N2, também coração. A 14F.4F superou a elegibilidade de coração do labirinto de canto. Labirinto de passagem não gera recompensa material.
- DD: coração unitário. Poções configuráveis em `AdventureRewardRuntime` (`potionQuantity`): 1/2/3/4 em N1/N2/N3/N4, como coletáveis individuais no ponto de entrega nativo. O histórico mantém uma oportunidade por puzzle e conta cada unidade disponibilizada e adquirida.
- CA focalizada: `functional-selection.test.js` e `reward-history.test.js --material` passaram. Seeds 2002 N2/N4, 2024 N3 e 2019 N2 exercitaram os cinco tipos de puzzle com material; 55 confirmou passagem sem oferta. As poções excedentes permaneceram coletáveis ao atingir 99 unidades; o labirinto preservou as sobras na revisita.
- CA focalizada: `reward-browser.test.js --material`, Edge headless, confirmou pacotes e histórico iguais em sync/Worker nas seeds 2019 N2 e 2002 N3. P: validação visual e de jogabilidade manual.

## Habilidades em puzzles 14F.4D — 22/12/2026
- DD: sorteio de referência de 50% nos puzzles elegíveis sem vínculo funcional da primeira fase. Na 14F.4D não havia cota mínima; a 14F.4G introduziu mínimo configurável por fase (ver abaixo). A meta é uma aquisição; o plano reserva no máximo duas ofertas. Habilidade nova e evolução contam uma unidade cada, somente quando confirmadas. Adiar preserva a oferta original.
- A escolha de três permanece em `AdventureSkillRewards.js`, com catálogo, níveis e probabilidades existentes. Espinhos e labirintos de canto oferecem na montagem; Sokoban, espelhos e mímico mantêm a entrega nativa. Afinidades ficam pendentes; para orçamento e compensação, ver 14F.4E.
- CA focalizada em Node: `functional-selection.test.js --puzzle-skills`, `reward-history.test.js --puzzle-skills` e `skill-choice.test.js`. Seed 2002 N1: três candidatos sorteados, duas ofertas publicadas; Reserva arcana N1 nos espelhos (mapa 3) e N2 no mímico (mapa 7), com uma poção no Sokoban. Seed 7 N2: oferta visível nos espinhos (mapa 4). Seed 55 padrão: habilidade no Sokoban, drenagem preservada e passagem sem recompensa. P: validação manual; nenhum navegador executado nesta etapa.

## Orçamento e diversidade 14F.4E — 23/12/2026
- DD: metas/limites acumulados de habilidade F1–F6: `1/2`, `3/4`, `5/7`, `8/10`, `11/14`, `14/17`. A política de `AdventureRewardRuntime` usa o snapshot imutável da entrada na fase. Acrescenta 10 pontos aos 50% por oferta efetiva faltante à meta acumulada anterior, até 70%. Ofertas disponibilizadas e não adquiridas contam para a compensação; aquisições anteriores reduzem o teto de novas ofertas.
- DD: a partir de dois puzzles elegíveis sem vínculo funcional, pelo menos um usa o seletor de poção/coração. Vínculos funcionais continuam prioritários e labirinto de passagem não é fonte.
- CA unitária: `node tests/adventure/reward-history.test.js --skill-budget` cobre tabela, parâmetros alternativos, snapshot, compensação, orçamento, diversidade e desempate determinístico. A política não cria puzzles, mapas nem transições para fases futuras.

## Névoa e saturação 14F.4F — 23/12/2026
- DD: no labirinto de canto, a recompensa só é desenhada quando o ponto está no alcance da luz nativa. A oferta de equipamento vinculada ao labirinto foi movida da camada do HUD para antes da máscara, incluindo ícone, texto e efeitos. A névoa, a âncora e a coleta permanecem nativas.
- DD: a seleção natural recertifica a combinação sem um vínculo opcional se ele consumir a última vaga comum. Os vínculos obrigatórios preservam a fonte e a prova de obrigatoriedade. Os puzzles do plano base permanecem os mesmos.
- CA unitária: `maze-runtime.test.js --reward-fog` e `functional-selection.test.js --saturation`. Sonda do plano local da seed 113, Santuário, dificuldade 5, orçamento tático: alavanca obrigatória no mapa 2, chave obrigatória no mapa 5 e poção de HP no labirinto de canto do mapa 6. P: validação manual.

## Garantia mínima de ofertas 14F.4G — 23/12/2026
- DD: `skillBudgets`/`skillPolicy` passam a aceitar `minimum` por fase; somente F1 tem mínimo 1, F2–F6 ficam sem mínimo (**F2 revista na 15M.3.1: mínimo 1**). Probabilidade-base de 50%, limite acumulado, prioridade dos vínculos funcionais, adiamento/ignorância da oferta, histórico e compensação permanecem.
- DD: depois do sorteio natural de `selectPuzzleSkills`, `applySkillMinimum` garante o mínimo usando somente puzzles elegíveis já existentes sem vínculo funcional, em ordem determinística por seed/id e respeitando `remainingOffers`. O mínimo prevalece sobre a reserva de diversidade quando a configuração exige mais ofertas do que a reserva permitiria.
- DD: sem elegível suficiente, o déficit fica registrado em `snapshot().skillDeficits` (e na política publicada da fase), sem criar oportunidade fictícia no ledger, puzzles adicionais ou alterar vínculos obrigatórios.
- CA unitária: `reward-history.test.js --skill-minimum`, `--skill-budget`, `--puzzle-skills`, `--material`, `functional-selection.test.js` e `--puzzle-skills`. Sonda da seed 6, Santuário, dificuldade 5, tático, planejamento sync: sorteio natural de F1 vazio; garantia seleciona o Sokoban do mapa 3, mantendo o espinho do mapa 4 com poção de Mana. P: validação manual.

## Mínimo estrutural 14F.5R1 — 23/12/2026
- DD: substitui a publicação com déficit da 14F.4G. O orçamento de habilidade é compartilhado entre planejador e runtime em `AdventureSkillOfferPolicy`; F1 exige uma fonte material livre. Seleção funcional e fallback recusam composição abaixo do mínimo; quando as vagas nativas não oferecem fontes suficientes, a seleção pode priorizar fontes materiais dentro do mesmo orçamento e recertificar o plano. Validação do pacote e projeção da recompensa impedem publicação abaixo do mínimo.
- CA focalizada: seed 1076, Santuário D1, recusou o Sokoban saturado pela proposta de alavanca e um fallback sem vaga material. O fallback certificado aceito usa chave obrigatória fora do puzzle e habilidade nos espinhos (`mapId=1`). A seed 113 preservou os dois vínculos obrigatórios e a habilidade no labirinto. `functional-selection.test.js --skill-minimum-structural` e `--saturation`, `reward-history.test.js --skill-minimum` e `--skill-budget`; pacotes e histórico equivalentes sync/Worker em thread Node nas duas seeds. Sem nova campanha de 100 seeds.

## Encerramento 14F — 23/12/2026
- DD vigente: um plano publicado deve atingir o mínimo configurado de ofertas de habilidade daquela fase (F1=1; F2=1 desde a 15M.3.1; F3–F6 sem mínimo). Seleção, fallback e validação rejeitam planos abaixo do mínimo; a publicação com déficit da 14F.4G foi superada. Oferta planejada não é aquisição obrigatória.
- CA final 14F.5R2: 100/100 planos naturais de F1 publicados com oferta (57 pelo sorteio; 43 pela garantia), zero violações, determinismo 10/10 e equivalência sync/Worker 5/5 em Node. Registros em `C:\sokoban\BlueMoon_Aventura_14F5R2_relatorio.md`. Certificação de planejamento e publicação; não equivale à validação manual.

## Disponibilidade da bota antilava — 15E.1.2 (24/12/2026)
- DD (usuário): **planejamento da progressão** e **disponibilidade da recompensa** são coisas distintas. Apresentar a lava antes da bota é preferência de planejamento, nunca condição de descoberta, materialização, disponibilidade ou coleta. A exploração não linear permite qualquer ordem; o jogador pode deixar a bota, voltar depois ou usar o consumível antilava. Não introduzir mecanismos que imponham sequência.
- DD: bota atribuída segue só as regras da origem (montagem, resolução do puzzle, baú ou livre). Sem novas origens e sem lista de exceções por puzzle.
- Implementação: removido o filtro "lava vista" de `AdventureLavaRuntime.offers`; substitui a exceção de espinhos da 15E.1.1. Distribuição, proximidade no planejamento, mapas e dependências inalterados.
- CA: `boots-availability.test.js`. P: validação manual.

## Equipamento mínimo e recuperação da geração (15M.1D.3, 01/01/2027)
- DD (usuário): toda fase da Aventura oferece ao menos um equipamento, em qualquer tema e tamanho; obter é opcional; sem máximo novo e sem exigir arena. Poções não têm mínimo, pois também se compram.
- Implementação: `AdventureRewardRuntime.prepare`, na publicação; o plano da fase não muda. Conta puzzle, arena, lava e botas antilava. Só com zero, um tesouro de sala opcional vira equipamento em baú cinza: primeiro entre os de ouro, senão um coração. Sorteio, raridade e espaço são os de `planEquipment`.
- Sem nenhum tesouro na fase (nunca visto nas 480): baú cinza próprio em `secondarySpot`, com piso livre em volta, a 4 células ou mais dos portais, longe de inimigos, puzzles e obstáculos; a entrada é o último recurso.
- Limite: só a F1 tem entrada em `equipmentBudgets`; a próxima fase planejada precisa da sua.
- 240 fases por tema, antes → depois: Cavernas 29 sem equipamento → 0 (equipamentos 235 → 264, ouro 224 → 205, corações 424 → 414); Fortaleza 11 → 0 (255 → 266, 244 → 238, 407 → 402). Habilidades, poções, chaves e mecanismos iguais.
- Recuperação: `AdventurePlanningRecovery`, em volta de `AdventurePhasePuzzles.planPhase`, para qualquer tema. Até 4 tentativas; a primeira é a seed do jogador, intocada; as outras refazem a fase inteira com `seed:retry:n` e as mesmas regras. Só repete recusa declarada (`planRefusal`, em `AdventureObstacleJointPlan`); erro de programação aparece na hora.
- O pacote recuperado leva em `seed` a seed derivada, da qual tudo se refaz, e em `recovery` a seed do jogador, a tentativa e as causas (`planningStatus().recovery`). Partida, chefe, loja e saques seguem com a seed do jogador.
- Esgotadas as tentativas: portão da antessala fechado com aviso. Desde a 15N.2, um novo toque pede outra rodada, com seeds novas.
- Seed 278 em A (15M.1D): a geometria sorteada não deu lugar a nenhuma das nove famílias, e a fase ficou sem puzzle para a habilidade mínima. Refazer só os puzzles não resolve. Recupera na 2ª tentativa, pelo Worker. Recusas nas 480 fases de referência: 0.
- CA: `tests/adventure/phase-guarantees.test.js`.

## Distribuição da F2 e das próximas fases (15M.3, DD do usuário, 01/01/2027)
- F2 (no jogo): mínimo de um equipamento, 40% de chance de mais um no orçamento, 45/45/10 comum/incomum/raro, +0, sorteio uniforme no mesmo slot e raridade. Baú do chefe 30/60/10. Poções sem mínimo.
- Planejado, não implementado (comum/incomum/raro/épico/lendário): F3 25/55/20; F4 10/50/35/5; F5 0/40/45/15; F6 0/25/50/25; F7 0/10/50/35/5; F8 0/0/50/40/10; F9 0/0/25/55/20.
- Raros: compra 100 e melhorias 30/60/90 já têm preço, mas a loja após F1 só vende comuns e incomuns.
- Pesos de nível dos puzzles por fase: ver 01. A F2 usa 40/60; o N2 sem lugar certificado é refeito como N1 (64 fases: 80 N1, 137 N2).
- O número de puzzles e o segundo equipamento da F2: ver a 15M.3.1, logo abaixo. O peso da lava ambiente segue próprio da F1.
- Corrigido: a lava espacial escolhida pelo planejamento conjunto era tomada pela ambiental na conferência (`AdventurePlanningProtocol`), e a fase era recusada para sempre. A linha é anterior à 15M.3 e vale também para a F1, onde não foi reproduzida. F2 seed 110.
- Botas antilava: seguem com Lyra; o planejamento não olha o que ela veste. O caminho obrigatório é certificado sem botas, então trocá-las na F2 nunca o fecha. Corrigido: a marca de "já pego" valia para a partida inteira e escondia as botas da F2 de quem pegou as da F1; agora é por fase. CA: `phase-lava.test.js` (seed 104).

## Puzzles progressivos, habilidade mínima, segundo equipamento e drops sobre buracos — 15M.3.1 (01/01/2027, sem avaliação manual)
- DD (usuário): `mínimo(F) = ceil(mínimo(F1) × menos mapas(F) / menos mapas(F1))`, mesma convenção em todas as fases; F1 igual; não completar só com passagens; não criar salas nem enfraquecer certificação.
- Implementação: `AdventureCampaign.puzzleGoal(fase, dificuldade, mapas)`. Conta o total da fase, passagens e cantos. F1: 3 (D1–2) ou 4 (D3–5) em 5 a 7 mapas. F2 tem 7 a 9: 5/5/6 e 5/6/7, com mais um a cada dois mapas além do mínimo. O teto é mapas − 2: a entrada e a saída nunca recebem puzzle, regra antiga de todas as famílias.
- O núcleo certificado com os obstáculos segue em 2 ou 3. Os demais entram em `morePuzzles`, só de canto (com recompensa), depois da arena e da lava ambiente, que assim não perdem mapa. O protocolo desfaz e confere um a um.
- Escolha de implementação, não pedida pelo usuário: a vaga tenta primeiro famílias ainda ausentes e só repete uma, noutro mapa, quando nenhuma cabe. Se nada couber, a fase é publicada com menos, sem nova tentativa de planejamento.
- DD (usuário): habilidades F1 meta 1, limite 2, mínimo 1; F2 meta acumulada 3, limite acumulado 4, mínimo próprio 1. O mínimo é de oferta. O limite desconta aquisições, como antes.
- DD (usuário): equipamento adicional da F2, quando sorteado, usa fonte elegível, puzzle opcional, tesouro de ouro e por fim coração ou Mana; nunca um baú próprio (`convert` em `equipmentBudgets`). O baú próprio continua só para o mínimo. As botas antilava continuam contando no orçamento da fase (15M.1D.3).
- CA, 80 seeds da F2, antes → depois: puzzles 3,48 → 4,70 (mín. 2 → 3); com recompensa 3,09 → 4,31; habilidades da F2 0,96 → 1,73 (fases sem nenhuma 16 → 0); acumuladas 2,19 → 2,95; orçamento de dois equipamentos atendido em 23 → 27 de 27 sorteados, contando as botas antilava (dois convencionais: 14 → 18); poções 1,04 → 1,56; ouro em puzzle 0,24 → 0,35; corações 2,50 → 2,39; raros 6 → 6; arenas 18 → 19; lava 25 → 25; recuperações 0 → 0.
- A referência 3/4 da F1 é a nominal; na prática ela tem 3,01 em média (80 seeds, 1 a 4).
- P: o mínimo é buscado, não garantido: 32 das 80 fases ficam abaixo de 5 puzzles por falta de mapa (chave e porta reservam até três) ou de geometria.
- **15N, retificação: mínimo, meta e publicado são três números.** DD (usuário), mínimo aprovado = `ceil(2 ou 3 × 7/5)`: **3 em D1–D2 e 5 em D3–D5** na F2 (`AdventureCampaign.puzzleMinimum`). Meta = `puzzleGoal`, acima, que conta o puzzle extra e o tamanho da fase. As "32 abaixo de 5" não mediam descumprimento do mínimo.
- CA 15N, mesmas 80 seeds: abaixo do mínimo **0 de 32 em D1–D2 e 19 de 48 em D3–D5** (D3 3, D4 11, D5 5; antes dos slimes eram 20). Por tamanho, em D3–D5: 10 de 14 com 7 mapas, 7 de 18 com 8, 2 de 16 com 9. Cálculo e aplicação estão certos: todas as famílias são tentadas, com e sem repetição. **Resolvido na 15N.1.**
- **15N.1 (01/01/2027, sem commit): o mínimo é condição de publicação da F2 em diante** (DD). A meta segue como alvo e pode ficar por cumprir. Causa dos 19 casos: a reserva era do mapa inteiro, embora porta, chave, lava, botas e alavanca ocupem poucas células.
- Ordem de recuperação, só quando falta puzzle para o mínimo: planejamento de sempre → `shared` (canto em mapa com elemento funcional e sem puzzle) → outra distribuição válida dos elementos na mesma base (uma, `joint.skip`) → `second` (segundo puzzle num mapa que já tem um) → recusa da fase, que `AdventurePlanningRecovery` replaneja com seed derivada (4 tentativas no total; geometria, elementos e quantidade de mapas mudam juntos). Esgotadas, erro explícito com causa e seed.
- Mapa compartilhado: terreno, mecanismos e o outro puzzle não mudam; só o inimigo ou a recompensa que estava no lugar vai para a célula válida mais próxima, com o mesmo elenco. Folga de duas células entre puzzles. Nunca: primeiro mapa, mapa de saída, mapa da arena, duas passagens, duas famílias do mesmo campo (labirinto e sua passagem), barreiras N2+ (exigem inimigos dentro da sala), mapa cujo piso não é uma peça só (prêmio fechado do mímico de canto). O segundo puzzle é sempre de canto; a passagem só entra pelo planejamento de sempre.
- CA 15N.1, nas 19 seeds: 7 só com mapa compartilhado, 1 com redistribuição (67), 9 com segundo puzzle, 2 com recuperação (23, com 8 mapas como antes; 38, de 7 para 9). Planejamento médio de 3,1 para 4,0 s, pior caso 9,5 s (Node, seis processos). Distribuição de recompensas sem recalibrar: as ofertas de habilidade dessas fases subiram de 1,3 para 2,3 em média (15 seeds), dentro da meta 3 e do limite 4 da F2, porque havia puzzles de menos para cumpri-la.
- Limites conhecidos: compartilhar serve só ao mínimo, não à meta; a chave e as recompensas de cada puzzle são independentes (CA no Edge); esgotadas as tentativas, o portão mostra a mensagem e o console traz causa e seeds, e tentar de novo dá o mesmo resultado. Preexistente: o protocolo não refaz a colocação de inimigos de mapas comuns.
- ~~P: `Inputs.placementConfig` não passa a fase~~ **Corrigido na 15N.2** (ver a seção própria, no fim).
- Causa das 19, sem correção (P, decisão do usuário): em **11** não sobra mapa (chave e porta, alavanca, lava ou arena reservam todos; seeds 8, 13, 27, 28, 53, 54, 59, 63, 67, 77, 79); em **8** os mapas que sobram são recusados por geometria, conteúdo ou elite já fixado (3, 4, 23, 33, 38, 49, 68, 73). Primeiro e último mapa nunca recebem puzzle: com 7 mapas restam 5, e o mínimo 5 exige todos. Ceder a arena opcional resolveu 1 de 20.
- DD (usuário): no Aventura, drop coletável não impede a alavanca; o que fica sobre um buraco novo vai para a célula segura mais próxima. Lyra, inimigos, objetos e baús ainda fechados continuam impedindo. `AdventureLeverRuntime.rehome`: mesmo objeto; busca a partir do drop, de preferência onde Lyra alcança; moedas podem dividir célula. CA: `lever-drops.test.js`.

## Integridade da geração — 15N.2 (02/01/2027, sem commit, sem avaliação manual)
- **Orçamento (causa):** as famílias pediam a colocação dos inimigos sem informar a fase, e o orçamento caía no da F1. Publicavam com atributos da F1: sokoban, espelhos, espinhos, barreiras N2+ e disparadores de passagem N2+. Só validavam com o elenco da F1: labirinto, labirinto de passagem, mímico, abismo, disparadores N1, barreiras N1. Agora `Budget.encounter` é a única porta, e um pedido sem fase é erro. A escala da F2 não mudou.
- CA, 41 fases da F2 (31 Cavernas, 10 Fortaleza): inimigos com atributos da F1, 245 de 1119 → 0 de 1135 nas Cavernas e 88 de 370 → 0 de 376 na Fortaleza. Nas Cavernas, XP total +5,7%, HP total +6,9%, slimes 126 → 154; tesouros iguais. Exemplo, seed 59, mapa 3: ogro 161/24/37 → 217/26/50 (HP/defesa/dano), XP 72 → 86. Mapas convencionais já usavam o orçamento certo e não mudaram.
- O orçamento certo muda a composição, e com ela alguns puzzles: seed 10 (D1) 5 → 3, no mínimo; seed 38, 7 → 6; seed 9, 6 → 7.
- **Certificado dos inimigos:** `model/AdventureEnemyCertificate.js`, usado pelo planejador e pelo protocolo. Refaz o encontro da fase e confere quem (espécie, atributos, orçamento, variante) e onde (parede, corpo, terreno, chegada, puzzle, arena, interativos, outro inimigo, acesso a pé). O mapa é conferido como a cena o recebe, com volumes. Lugar ruim em colocação comum: mesma espécie na célula válida mais próxima; sem nenhuma, recusa. Colocação que pertence ao plano de um puzzle não é mexida: o candidato é recusado e tenta-se outro; no fecho da fase, ela é replanejada. Nunca some inimigo nem troca elite em silêncio.
- **Barreiras (DD, mantida):** 0, 1, 2 e 2 inimigos internos em N1–N4, e N2+ não entra em mapa compartilhado. O certificado exige o número exato.
- **Recuperação no portão (DD):** esgotada uma rodada de 4 tentativas, tocar no portão pede a seguinte, `cfg.round`, que continua a conta (`retry:4` a `retry:7`, e assim por diante) e não repete seed recusada. Automática só a primeira. Erro de programação ou de transporte não sorteia outra fase. `planningStatus()` traz `round` e `refused`. O portão mostra "Preparando a fase novamente".
