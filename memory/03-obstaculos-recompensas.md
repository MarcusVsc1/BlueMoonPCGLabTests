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
- DD: `skillBudgets`/`skillPolicy` passam a aceitar `minimum` por fase; somente F1 tem mínimo 1, F2–F6 ficam sem mínimo. Probabilidade-base de 50%, limite acumulado, prioridade dos vínculos funcionais, adiamento/ignorância da oferta, histórico e compensação permanecem.
- DD: depois do sorteio natural de `selectPuzzleSkills`, `applySkillMinimum` garante o mínimo usando somente puzzles elegíveis já existentes sem vínculo funcional, em ordem determinística por seed/id e respeitando `remainingOffers`. O mínimo prevalece sobre a reserva de diversidade quando a configuração exige mais ofertas do que a reserva permitiria.
- DD: sem elegível suficiente, o déficit fica registrado em `snapshot().skillDeficits` (e na política publicada da fase), sem criar oportunidade fictícia no ledger, puzzles adicionais ou alterar vínculos obrigatórios.
- CA unitária: `reward-history.test.js --skill-minimum`, `--skill-budget`, `--puzzle-skills`, `--material`, `functional-selection.test.js` e `--puzzle-skills`. Sonda da seed 6, Santuário, dificuldade 5, tático, planejamento sync: sorteio natural de F1 vazio; garantia seleciona o Sokoban do mapa 3, mantendo o espinho do mapa 4 com poção de Mana. P: validação manual.

## Mínimo estrutural 14F.5R1 — 23/12/2026
- DD: substitui a publicação com déficit da 14F.4G. O orçamento de habilidade é compartilhado entre planejador e runtime em `AdventureSkillOfferPolicy`; F1 exige uma fonte material livre. Seleção funcional e fallback recusam composição abaixo do mínimo; quando as vagas nativas não oferecem fontes suficientes, a seleção pode priorizar fontes materiais dentro do mesmo orçamento e recertificar o plano. Validação do pacote e projeção da recompensa impedem publicação abaixo do mínimo.
- CA focalizada: seed 1076, Santuário D1, recusou o Sokoban saturado pela proposta de alavanca e um fallback sem vaga material. O fallback certificado aceito usa chave obrigatória fora do puzzle e habilidade nos espinhos (`mapId=1`). A seed 113 preservou os dois vínculos obrigatórios e a habilidade no labirinto. `functional-selection.test.js --skill-minimum-structural` e `--saturation`, `reward-history.test.js --skill-minimum` e `--skill-budget`; pacotes e histórico equivalentes sync/Worker em thread Node nas duas seeds. Sem nova campanha de 100 seeds.

## Encerramento 14F — 23/12/2026
- DD vigente: um plano publicado deve atingir o mínimo configurado de ofertas de habilidade daquela fase (F1=1; F2–F6 sem mínimo). Seleção, fallback e validação rejeitam planos abaixo do mínimo; a publicação com déficit da 14F.4G foi superada. Oferta planejada não é aquisição obrigatória.
- CA final 14F.5R2: 100/100 planos naturais de F1 publicados com oferta (57 pelo sorteio; 43 pela garantia), zero violações, determinismo 10/10 e equivalência sync/Worker 5/5 em Node. Registros em `C:\sokoban\BlueMoon_Aventura_14F5R2_relatorio.md`. Certificação de planejamento e publicação; não equivale à validação manual.

## Disponibilidade da bota antilava — 15E.1.2 (24/12/2026)
- DD (usuário): **planejamento da progressão** e **disponibilidade da recompensa** são coisas distintas. Apresentar a lava antes da bota é preferência de planejamento, nunca condição de descoberta, materialização, disponibilidade ou coleta. A exploração não linear permite qualquer ordem; o jogador pode deixar a bota, voltar depois ou usar o consumível antilava. Não introduzir mecanismos que imponham sequência.
- DD: bota atribuída segue só as regras da origem (montagem, resolução do puzzle, baú ou livre). Sem novas origens e sem lista de exceções por puzzle.
- Implementação: removido o filtro "lava vista" de `AdventureLavaRuntime.offers`; substitui a exceção de espinhos da 15E.1.1. Distribuição, proximidade no planejamento, mapas e dependências inalterados.
- CA: `boots-availability.test.js`. P: validação manual.
