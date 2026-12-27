# Geração e puzzles

## Contratos
- DD: aproveitar regiões naturais para reservas espaciais; não usar MCTS para mera avaliação de espaço. Conectividade e ausência de bypass/softlock são restrições, diversidade é objetivo. Grafos podem ter ciclos; verificar dependências e caminhos alternativos.
- H: Tradicional usa Kruskal nas conexões, Prim em labirintos, corredores retos; tamanhos 12/30/40 salas, sala máxima 10×10, teleportes iniciais em hexágono. Não impor estes limites históricos a todos os mapas Aventura.
- DD: nível 1 de puzzle sem inimigos; nível 2+ pode ter inimigos em áreas elegíveis conforme família; não generalizar contratos.
- CA 14F.4B.1: espinhos e espelhos preferem uma faixa próxima do centro do piso natural entre regiões do mesmo nível de qualidade e faixa de tamanho. Mantêm-se a seleção por seed, o fallback e os validadores. Sokoban, mímico de canto e labirintos mantêm seus contratos de reserva.

| Família | Regras registradas |
|---|---|
| Sokoban | Canto, paredes cercando, tileset próprio, sem contorno das caixas, sair reseta, sem botão reset na Aventura, magia desativada, espada original, inimigos evitam reserva. Quadrante apenas par. Entrega após resolução. |
| Espinhos | Qualquer região elegível; cruz, X, sala inteira, anéis alternados, quadrantes pares, fileiras/colunas pares ou ímpares. Piso xadrez para leitura. Dano reduzido por defesa e escala por nível. Recompensa montada imediatamente. |
| Labirinto de canto | Tesouro, canto, sem inimigos, sem adjacência/ciclos no labirinto. Recompensa imediata. |
| Labirinto de passagem | Sem inimigos; sem recompensa material na regra 14F.3D. |
| Path tiroE | Inspiração DKC3, simetria lateral, corredor central, buracos, tesouro distante, sem inimigos no canto, sem Path em hubs, SFX de proximidade, inimigos guardam saída a partir de N2 quando elegível. |
| Espelhos | Reflexão de Lyra/gárgulas, absorção/saída com fade, destino azul; runeoff.ogg, runcomplete.ogg, flash.ogg, reflection.ogg. Resolução nativa; upgrades de magia não devem invalidar puzzle. |
| Mímico | VM: puzzles complexos e HUD/câmera ampliada; testar movimentação completa. Entrega após resolução. Balanceamento proporcional de recompensas adiado. |

## Mímico de passagem — 15B.1 (23/12/2026)
- O catálogo publicado de F1 usa a mesma vaga e peso de família para canto/passagem. A passagem usa reserva de duas regiões externas e entrada a montante aprovada pelo `MimicPathAgent`, com o solver e o replay físicos nativos; a composição valida a partição de portais. O plano guarda a geometria transitável após resolver. A montagem nativa fecha a saída interna e conserva a abertura no mapa revisitado.
- Passagem sem recompensa material, vínculo funcional ou crédito de XP/Ultimate pela resolução; não supre o mínimo estrutural. N1 no sorteio padrão; o planejador aceita N1–N4 e pode recusar geometria/nível sem certificado.
- CA focalizada: `mimic-phase-plan.test.js --passage` (N1 natural, N2–N4 dirigidos, resolução/revisita e histórico); `mimic-runtime.test.js --unit-only`, `mimic-stage-lifecycle.test.js`, `tests/mimic/path.test.js`, `puzzle-topology.test.js` e `functional-selection.test.js --skill-minimum-structural`. Publicações sync/Worker iguais em Node na seed 1012. URL manual: `http://127.0.0.1:8775/index.html?seed=1012&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync` (ou `worker`). Mapa 2 (`mapId=1`).

## Barreiras alternáveis na Aventura — 15B.2 (23/12/2026)
- Um ticket `barriers` (peso 1) com variantes canto/passagem; famílias `barriers` e `barriers-passage`, só no registro distribuído (sem modo diagnóstico próprio). Gerador, solver, dificuldade e runtime são os nativos (`AdventureBarrierPlan`/`AdventureBarrierRuntime`).
- DD (usuário, 23/12): canto pode guardar chave, botas ou alavanca, como os demais. Inimigos internos N1/N2/N3/N4 = 0/1/2/2, retirados do elenco do próprio mapa (só espécies do pool nativo; sem elegível o candidato é recusado), sem aumentar densidade ou XP. N1 usa o isolamento de puzzle; N2+ não (**substituído em 24/12, 15E.4A.3: barreiras não usam isolamento em nenhum nível**). Não generalizar para outras famílias.
- Canto: recompensa no objetivo, disponível na montagem; só se coleta de piso legal e a coleta primária (ou chave) abre os portões. Passagem: sem recompensa, sem conclusão, estado persiste. Sem bônus opcional de exploração na Aventura. Botão de reset nativo mantido.
- P: com botas ou alavanca não há evento de conclusão do puzzle (portões continuam alternáveis; certificação sem softlock). N4 é raro, sobretudo na passagem (recusa legítima no orçamento). N1 é o único nível do sorteio padrão.
- CA: `node tests/adventure/barrier-phase-plan.test.js` (canto 9, passagem 8, chave 40, botas 109, alavancas dirigidas 9 e 2, N2–N3 no planejador, revisita, sync/Worker em contexto Node). N2/N3 montados conferidos por sonda (1/2 inimigos internos, elenco inalterado).
- P (validação manual): URL base `http://127.0.0.1:8775/index.html?seed=N&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync` (ou `worker`): canto N=9, passagem N=8, ambas no mapa 2.
- 15B.1, validação manual ainda pendente: a seed 1012 deixou de sortear o mímico de passagem; usar a seed 5 com os mesmos parâmetros (mapa 3).
- Testes com seeds anteriores à 15B.2 usam `pinPreBarrierFamilies` (sorteio das seis famílias); não provam distribuição natural.

## Disparadores hostis (tiroE) na Aventura — 15B.3 (24/12/2026)
- Um ticket `projectiles` (peso 1), variantes canto/passagem, famílias `projectiles` e `projectiles-passage`; independente de `FireballTrapAgent`; sem tiroQ. Adaptador, gerador, validador e runtime nativos (`AdventureProjectilePlan`/`AdventureProjectileRuntime`). A sala nativa inclui o anel de paredes, mapeado na borda da região (interior até 8×8).
- DD (pedido do usuário): canto sem inimigos internos. O nativo cria guardiões no canto a partir de N2; a Aventura não os cria. Passagem N2+: guardiões nativos (N2 diabinho; N3 caveira+diabinho; N4 ogro+caveira) retirados do elenco do mapa, sem aumentar contagem/XP; entram no gatilho nativo e contam para abrir portais.
- Canto aceita poção, habilidade, chave e botas; alavanca não (regra nativa de elegibilidade). Passagem sem recompensa. Disparos seguem após coleta e revisita. Isolamento `projectiles` (canto e passagem N1) barra inimigos, mas os disparos do puzzle causam dano.
- Sorteio padrão é N1; N2+ só dirigido (`bmAdventurePuzzleLevel`). Sem nova política de níveis. Raridades observadas (amostra pequena): passagem N3 quase sempre recusada e N4 sem geometria; `mobile` não saiu (o nativo exige porta junto a uma borda); N1 sorteou `open` e `run`; `fixed` só N3+ (visto no canto). Critérios de certificação inalterados.
- CA: `node tests/adventure/projectile-phase-plan.test.js` (canto 3, passagem 1, chave 8, botas 75, guardiões dirigidos N2 seed 1 e N3 seed 23; dano real, revisita, sync/Worker em Node). A travessia temporal é a do certificado nativo; não foi repetida quadro a quadro na Aventura. Tradicional idêntico em 4 dungeons com disparadores.
- P (validação manual): URL base da 15B.2; canto N=3 (mapa 4), passagem N=1 (mapa 2), chave N=8 e botas N=75 (mapa 6). Dirigido: N=1 ou 23 com `&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=2` (ou 3).
- URLs vigentes das etapas anteriores (substituem as acima): mímico de passagem N=30 (mapa 2); barreiras de canto N=2 (mapa 5); barreiras de passagem N=8 (mapa 2). As seeds de chave/botas das barreiras (40/109) deixaram de ser naturais.

## Baús de recompensa — 15C (24/12/2026)
- DD (usuário): vermelho = recompensas de barreiras de canto, espinhos e tiroE de canto; cinza = demais recompensas de mapa (livres ou com inimigos vivos, sem exigir limpeza); azul preparado, sem uso. Sem baú: labirinto, sokoban, espelhos, mímico, drops, corações, lojas/NPCs, alavancas, passagens. Cor = origem, não raridade; conteúdo do planejamento.
- DD: abre só com golpe de espada (hitbox nativa), som único, 200 ms; a recompensa desliza 350 ms, até 1 tile na direção de Lyra, sem coleta durante o movimento. Fechado/abrindo colidem com Lyra e inimigos; aberto não. Abrir não é coletar nem concluir.
- DD (24/12, substitui a decisão anterior sobre reposicioná-los): os quatro equipamentos fixos (Lâmina lunar, Manto guardião, Botas do vento, Bracelete astral) eram **recursos temporários de teste** e não devem voltar ao fluxo normal da Aventura. Só com `bmAdventureEquipment=demo`, na apresentação antiga, sem baú. Sistema de equipamentos preservado; recompensas geradas (lâmina da lava, botas) seguem as regras de baú. P: política definitiva de distribuição de equipamentos (não implementada).
- Geração, certificados e Worker inalterados: o baú é camada de runtime. A navegação viva o trata como obstáculo (único desvio da matriz gerada).
- Limite conhecido: o certificado dos espinhos anda até a célula da recompensa; o golpe que abre o baú não é certificado. CA por sonda: em 8 de 10 modelos/níveis, golpe de perto da célula sem dano durante a abertura; `cross` N2 e `rings-alternating` N3 (golpe para baixo) exigem chegar um pouco mais perto (hitbox reserva do Node, sem máscara de pixels). P: validar no navegador; o mesmo vale para o tempo sob disparos.
- P (validação manual): URL base Fortaleza D3 tático. Vermelho: N=1 mapa 4 (espinhos), N=2 mapa 5 (barreiras, revisita), N=3 mapa 4 (tiroE), N=8 mapa 6 (chave). Cinza: N=2 mapa 6 (lâmina da lava), N=4 mapa 5 (botas antilava; disponíveis desde a chegada), N=51 mapa 5 (chave livre).

### 15C.1 — tamanho e desaparecimento (24/12/2026)
- M: validação manual da 15C aprovou abertura, som, animação, deslizamento e demais mecânicas; reprovou a proporção com Lyra e a sobreposição/visão do piso pelo baú aberto.
- DD (substitui o baú aberto permanente e sem colisão): arte e corpo a 70%, apoiados na base do tile, todas as cores, spritesheet intacto. Após o deslizamento: 1 s aberto e sólido, fade de 400 ms ainda sólido, depois some com a colisão, mesmo sem coleta. Sair do mapa durante o processo: na volta o baú já não existe e a recompensa está na posição final. Baús fechados persistem.
- Implementação: corpo 22,4 px limitado por eixo em `CollisionSystem.axis` (Lyra e inimigos); a navegação dos inimigos segue bloqueando o(s) tile(s) coberto(s). Profundidade pela base do baú × pés, intercalada nas duas metades nativas de `Scene.desenhar`.
- Corrigido junto: recompensa ancorada entre dois tiles tinha colisão deslocada da arte; ofertas de equipamento não mostravam o deslizamento.
- CA: `chest.test.js`. P: validação manual nas mesmas seeds da 15C (alcance real da espada usa máscara de pixels, ausente no Node).

H: joystick R2 reset Sokoban em contexto anterior; não reintroduzir reset dedicado na Aventura sem conferir modo. DD: evitar emboscadas na Aventura. P: divergências entre posição do grafo e layout (1/2 e 3); verificar se persistem. Referência de dependências: Venco e Lanzi, discussão histórica; não presumir que algoritmo tradicional suporta ciclos.

## Abismo de canto — 15F.2 (25/12/2026), dirigido
- `bmAdventureAbyss=1` (só F1 natural ou `distributed`): o abismo toma a primeira vaga do registro; sem mapa certificável, a vaga é sorteada normalmente (ex.: seed 1). Fora do sorteio natural: sem o parâmetro os pacotes não mudam.
- `AdventureAbyssPlan` (região retangular ≥6×6 murada, entrada fora de quina, `BMAbyssPath` nativo, só N1) e `AdventureAbyssRuntime` (tipo 8 + `PitFallSystem`, sem isolamento). Recompensas e vínculos (chave/botas) pelo pipeline compartilhado.
- O baú no beco é aberto encostando nele; do centro da célula anterior a espada não alcança.
- CA: `node tests/adventure/abyss-corner.test.js [seeds]`. URLs `?seed=N&bmAdventureAbyss=1`: 2 equipamento, 6 poção, 57 dinheiro, 5 chave, 24 botas, 3 habilidade. Edge headless (2, 4, 8): desenho, queda e baú. P: validação manual Edge/LibreWolf.

## Abismo de passagem — 15F.3 (25/12/2026), dirigido
- `bmAdventureAbyss=passage` (`=1` segue o canto): família `abyss-passage`, só N1, primeira vaga; sem mapa certificável, sorteio normal. Fora do sorteio natural.
- Reuso: `AdventureAbyssPlan/Runtime`, `BMAbyssPath` modo `passage`, `AdventurePassageRegion`, divisão de portais de `AdventureMazePassagePlan.cut`, certificado em `AdventurePhaseTopology`. Sem recompensa, baú, XP, carga ou isolamento; persistente.
- A passagem dirigida mantém a primeira vaga quando outra vaga ainda pode cumprir o mínimo de habilidade; ela nunca conta para o mínimo.
- CA: `node tests/adventure/abyss-passage.test.js [seeds]` (2, 6, 9, 23, 24). Edge headless (9, 23, 24). P: validação manual Edge/LibreWolf.

## Abismo no sorteio natural — 15F.4 (25/12/2026)
- M: canto (15F.2) e passagem (15F.3) validados pelo usuário em runtime.
- DD: um ticket de família, peso igual às demais, variantes canto/passagem 50/50 quando ambas elegíveis (política nativa; recusada uma, tenta a outra); só N1; a passagem PODE separar regiões obrigatórias, sem rota alternativa nem proteção em revisita; sem rebalanceamento automático.
- Puzzle de canto extra pode ser abismo (só canto). Com `bmAdventureAbyss=1|passage` o comportamento dirigido é o anterior. N2+ é futuro; XP de puzzles decidido na 15G.2: nenhum.
- Auditoria (100 padrão / 50 D3 tática, todas geradas): canto 20/13, passagem 2/4 (entradas do orçamento), extra 8/0; passagem muito mais recusada que o canto (sem candidato, mapa já reservado, mínimo de habilidade). Toda passagem observada é obrigatória para a saída.
- CA: `node tests/adventure/abyss-natural.test.js`. P: validação manual.

## Abismo — níveis geométricos N1/N2 (15H.2, 25/12/2026), dirigido
- DD: faixas em 01; dimensão mínima 6×6; mesma métrica no canto e na passagem; fora da faixa o candidato é recusado, nunca reclassificado.
- Uso: `?seed=N&bmAdventureAbyss=1|passage&bmAdventureAbyssLevel=1|2`. Só afeta o Abismo dirigido; sem o parâmetro (incluindo o sorteio natural) os pacotes são idênticos aos anteriores (30 seeds × 4 configurações). Valor diferente de 1/2 é erro.
- `AdventureAbyssPlan.measure`: M = curvas, com cada escadinha (segmentos de 1 passo alternando o sentido) contando uma manobra; G = pares de curvas no mesmo sentido separadas por 2 passos; pontuação M+G. Invariante a rotação, espelho e direção.
- Seleção: até 24 seeds nativas por região candidata (máx. 8 regiões), fica a primeira na faixa que também certifica; gerador, certificador e Tradicional intactos. O nível do puzzle/recompensa continua 1; `plan.geometry` (também em `AdventureAbyssRuntime.status`) só para teste/diagnóstico.
- CA (60 seeds, publicados): canto 58/58/58 e passagem 23/23/23 (sem faixa/N1/N2); mediana do planejador do abismo 86–104 ms, p95 161–172 (canto) e 292–380 (passagem). N1: 3 e 4; N2: 4–7, com 55% (canto) e 52% (passagem) em 4; passagem 7 é rara (5 em 97 nas seeds 61–300).
- Observado (comportamento da 15F.3, não alterado): na passagem dirigida com orçamento 1, a reserva da fonte mínima de habilidade descarta o abismo já planejado (14 de 60 seeds).
- CA: `node tests/adventure/abyss-geometry.test.js`. P: validação manual Edge/LibreWolf.

## Abismo — largura variável 15H.2.2 (25/12/2026), dirigido e experimental
- Uso: `bmAdventureAbyss=1|passage` + `bmAdventureAbyssLevel=1|2` (padrão 32/24) e/ou `bmAdventureAbyssWidth=32|28|24|20`; `bmAdventureAbyssDebug=1` pinta a área segura (verde), pés (vermelho) e último ponto seguro (azul). Sem nível nem largura: comportamento da 15F.4, pacotes idênticos (48 comparados). Largura não altera caminho, sala, M+G, inimigos nem recompensa; só `plan.surfaceWidth`.
- `model/AdventureAbyssSurface.js`: representação única de queda, desenho e diagnóstico. Cada lado voltado a um buraco perde (32−w)/2 px; células só tocando em quina nunca se unem. Matriz lógica intacta. Referência dos pés: centro + (0, +6).
- `PitFallSystem.setSurface(map,…)`, marca só do Aventura: varredura dos pés por eixo (passo 0,5 px); retorno ao último ponto seguro puxado ao eixo da própria célula (nunca avança). Sem superfície, regra nativa (centro); alavanca, atiradores e Tradicional intactos.
- `BMAbyss.standingCell`: perseguição e moedas usam a célula dos pés quando o centro está sobre o buraco (até 6 px no lado norte).
- Arte: camada por sala, montada no primeiro desenho com os autotiles de `cenario.png` (sem asset novo); sem borda de piso junto às paredes. Edge headless: montagem 30–50 ms (1ª vez), quadro não mais caro que o nativo.
- CA: `tests/adventure/abyss-surface.test.js`. O seguidor automático cruza tudo a 135 px/s e 60 FPS; a 30 FPS, 194,4 px/s ou 20 px há falhas dele, todas cruzadas com pequena variação de mira (não é impossibilidade). `enemy-crowd`, `enemy-spacing` e `reward-browser` já falhavam antes.
- P: validação manual Edge/LibreWolf; aprovação das larguras; distribuição natural; N3/N4.

## Abismo — acabamento das bordas 15H.2.3 (26/12/2026), só desenho
- M (usuário): na 15H.2.2 as bordas pareciam recorte geométrico.
- Causa (medida em `cenario.png`): o contorno rochoso ondula a 4–9 px da borda da célula; a 15H.2.2 pulava 5 px fixos (rocha em linha reta ou retângulo de piso escurecido) e não desenhava arte dentro da área segura.
- Solução em `AdventureAbyssSurface` (só `paint`): contorno original centrado no limite seguro (rocha avança até 2 px, piso aparece até 2 px além); quinas internas e externas em arco curto amostrando a mesma arte; borda junto às paredes como na 15H.2.2. Queda, retorno, larguras e diagnóstico inalterados (comparação em 3,1 milhões de pontos).
- CA: `abyss-surface.test.js` verifica rocha/piso a no máximo 2 px da superfície. Comparações (fora do jogo): `C:\Users\Marcus\Documents\BlueMoon-comparacoes\15H.2.3\`. P: validação estética Edge/LibreWolf.
- M (usuário): queda pelos pés e diferenciação por largura da 15H.2.2 validadas.

## Abismo — auditoria de largura 15H.2.1 (25/12/2026, somente leitura)
- M (usuário): N1 × N2 da 15H.2 pouco diferentes na aparência e na execução.
- Código: tile 32 px; queda quando o centro da Lyra (`pc.x/pc.y`) cruza a borda da célula, logo largura segura 32 px. Pés desenhados 6 px abaixo do centro. A arte de `cenario.png` deixa ~5 px (3–7) de piso visível dentro da célula do buraco: ~42 px visíveis (queda sobre piso aparente). Escadinhas formam faixas de 2 células, lidas como corredor largo. Arte e autotile são os mesmos do Tradicional.
- Medido no motor (11 rotas da 15H.2): trocas de comando 4–5 (N1) e 5–6 (N2), apesar de 5–10 curvas; sem contato diagonal entre trechos não consecutivos.
- Simulação (memória da VM) de superfície erodida em m px por lado: janela de curva 32−2m, de escadinha 32−4m; rotas completas nos dois sentidos a 135 px/s com m até 6; há quedas do seguidor com m=6 a 194,4 px/s. Velocidade máxima: 194,4 (botas do vento III, colete de explorador III, Passos ligeiros III).
- Proposta (NÃO aprovada): alinhar a arte à área segura; testar estreitamento uniforme só no Abismo da Aventura (marca própria por mapa; `bmAbyssTerrain` é compartilhado), sem mudar gerador; 87,5/75/62,5% são hipóteses.
- P (usuário): ponto de referência da queda, alinhamento da arte, largura de N2, escadinhas em N2.

## Abismo — auditoria de dificuldade geométrica 15H.1 (25/12/2026, somente leitura)
**Verificado no código:** `BMAbyssPath` não usa o nível na geometria (`limits()` usa sempre `maxProfile`; `profiles` = 4 cópias; curvas 5–12, comprimento por dimensão). Idêntico desde o primeiro commit (f576c83); o "antigo nível 4" citado no comentário não existe no Git, backups ou auditorias. No Tradicional o nível só muda os inimigos internos (0 / 1 / 1–2 / 2–3, `AbyssCombat.plan`); não há Abismo de passagem no Tradicional. `AbyssResourcePlanner.reserveResources` (corações N3/N4) nunca teve chamador. Aventura: só N1; regiões 6..10 (w,h≥6).
**Medido (gerador nativo, 100 seeds por dimensão e variante; N1–N4 idênticos em 1560/1560):** curvas médias 5,0 (6×6) a 7,2 (10×10) no canto e 5,6 a 7,8 na passagem: a variação vem do tamanho. 5×5 praticamente nunca certifica. 5×8/5×10: canto 100%, passagem 57–59% (6×6 83%). No planejador real (60 seeds, dirigido), baixar o lado mínimo para 5 (só em memória): canto 58→58, passagem 37→39 (retornos do planejador; correção 15H.2: publicados são 23 e 25 de 60); a recusa da passagem é geométrica (19) e orçamento de validação (4), não o gerador de caminho.
**Motor real:** todo segmento interno de 1 passo é escadinha (5130/5130) e a escadinha é atravessável segurando duas direções: "curvas encadeadas" não mede dificuldade. Projéteis cruzam buracos; a queda devolve ao último piso seguro (não perde progresso).
**Proposta SUPERADA pela 15H.2 (faixas aprovadas em 01; não usar):** classificar o caminho gerado por M + G (M = curvas com escadinha contando 1; G = par de curvas no mesmo sentido separadas por 2 passos): N1 ≤3, N2 4–5, N3 6–7, N4 ≥8; escolher por tentativas limitadas de seed em `AdventureAbyssPlan`, sem tocar no gerador nem no Tradicional. Amostra 6..10: 30/36/28/5%. F1 atual (N1): canto 40/41/17/2%, passagem 14/65/22/0% nessas faixas. Limiares são hipótese sem teste humano.
**P (usuário):** aprovar métrica/faixas; rotular o N1 atual; lado 5; inimigos internos; N3/N4 (6×6 quase não alcança; N4 é raro e pode exigir perfis no gerador). Hoje a F1 sorteia um único `naturalLevel=1`; os pesos 75/25 exigem sorteio de nível e liberar N2.

## Dificuldade das demais famílias — auditoria 15H.3 (26/12/2026, somente leitura)
Amostra: só o planejador nativo de cada família sobre a topologia real da F1 (`distributed`, sem obstáculos), 20 seeds em N1/N2 e 8 em N3/N4; Node headless, sem validação humana.

- Nível é um só por fase (`cfg.naturalLevel`, default 1; `bmAdventurePuzzleLevel`); o protocolo exige `entry.level===cfg.naturalLevel`. Puzzles só existem na fase 0 (F1).
- **Sem nível:** Sokoban (classificador 2/3 sem faixa pedida) e Labirinto canto/passagem: N1 = N2 na mesma seed (19/19, 19/19, 12/12).
- **N1→N2 medido:** Espelhos 2–3→3–4 espelhos, rotações med. 4→6, +1 inimigo na sala; Mímico movimentos med. 7→10, 1,8→5,4 s; Barreiras mínimo 1–2 sem escolha (12/19 com 1) → 2 (18/19), +1 inimigo; Espinhos ciclo 2,0→1,67 s, dano 15→18, +inimigo, 2 padrões novos de 7; Disparadores período 2→1,5 s, passagem +diabinho.
- **Publicação N1/N2 (de 20):** espelhos 19/19; mímico 19/19, passagem 5/5; barreiras 19/19, passagem 12/10; disparadores 19/19, passagem 14/6; espinhos 100/100 e 140/140 por padrão.
- **Baú × Espinhos:** com o baú sólido e golpe de espada (alcance 27–41 px no headless), X e listras têm rota sem espinho (X: 15/20 N1, 17/20 N2; listras 7/20). Confirmado no runtime headless (X seeds 7 e 8, listras seed 2, `bmAdventurePuzzle=spikes`, `rooms=12`). Cruz, anéis, xadrez, metades, onda e N3/N4 exigem espinho e têm rota até o golpe (rings-alternating N3 incluso).
- Um acerto de espinho/projétil dá 2 s de invulnerabilidade (HP 105, defesa 15): atravessar absorvendo dano é possível.
- **N3/N4:** mímico passagem 0/8; barreiras canto 5/8 e 2/8, passagem 3/8 e 1/8 (até 7 s por chamada); disparadores passagem 3/8 e 2/8; espelhos N4 6/8; disparadores `mobile` não apareceu.
- **P (usuário):** sorteio de nível por vaga (antes da família); famílias sem nível fora das vagas N2; atalho do baú; tolerância a dano.

## Espinhos e recompensas sob perigo — 15H.4A (26/12/2026), Aventura
- `AdventureSpikePatterns.natural(level)` exclui o X dos três sorteios naturais; `bmAdventureSpikeModel=x` continua dirigido. Tradicional intocado.
- Certificado (`AdventureSpikeSolver`): aproximação sem dano, golpe na caixa real da lâmina (`AdventureChest.BLADE`/`strikes`; alcance lateral ~38 px, sul 44, norte 31), baú sólido, liberação após 0,55 s, deslizamento (`AdventureChest.slide`), coleta a até 18 px e retorno. O espinho sob o baú não conta: o corpo do baú impede o contato.
- `secure()`: se a recompensa puder ser obtida sem nunca tocar espinho (grade de 1 px; baú ou coração solto), move a recompensa para outro ladrilho; em padrão de grupo único, acrescenta espinhos ao redor (`layout.guarded`). O X dirigido não passa por `secure`.
- **Cruz (26/12, vigente):** `secure()` devolve a cruz como desenhada (única isenta de atalho; ver 01). Substitui os números de cruz abaixo ("movidas"/"reforçadas"). Atalho medido no runtime, 5×5: das diagonais de baixo o golpe abre o baú e a recompensa desliza ~8 px até Lyra, coletada sem dano; coração solto sai encostando no canto.
- **Defeito da 15H.4A corrigido (26/12):** `solve()` ignorava o espinho de `floor(recompensa/32)` supondo o baú sobre ele; com recompensa **entre** ladrilhos (alguma dimensão par) o baú não cobre nenhum, e o certificado podia pisar espinho ativo (cruz, listras e xadrez em 18/18 tamanhos pares sintéticos). Agora só ignora com a recompensa no centro de um ladrilho; verificadores de `spike-models`/`spike-alternating` idem. Em salas pares, `full`, metades e anéis alternados certificam menos tamanhos.
- Antes (40 seeds por nível, verificador independente): atalho no baú em cruz 40/40 (N1 e N2), listras 16/40 e 17/40, X 38/40 e 39/40; anéis, xadrez, metades e onda 0. Depois: 40/40 certificados em todos os naturais, 0 atalho de baú ou coração. N1 cruz: 17 movidas, 21 reforçadas; listras 14 e 1. N2 cruz 21/17; listras 14/3. N3/N4 (12 seeds): mesmas taxas de publicação (quadrantes 3/12 antes e depois). **Corrige a 15H.3**, que usou a lâmina de fallback headless e não viu o atalho da cruz.
- Planejamento de Espinhos por chamada: mediana 28 → ~47 ms, p95 46 → ~135 ms, máx. 80 → ~270 ms (Node).
- Disparadores de canto: o certificado agora exige ponto ao lado do baú (obstáculo só do jogador) alcançável desde a porta e de volta, sob os tiros (`chest-unreachable`), com as mesmas margens do certificado nativo (`ProjectileLayoutGenerator.certifierOptions`). 39/40 em N1 e N2 antes e depois, mesmas salas; nenhuma recusa nova na amostra. Passagem inalterada.
- O sorteio natural mudou em relação à 15H.3 (sem o X): seeds antigas podem não reproduzir.
- CA: `tests/adventure/chest-strike.test.js` (44 casos runtime headless com comandos reais, 30/60 FPS, velocidade 1 e 1,25). Sync/Worker 16/16 fases. Suíte: 177/205; as 28 falhas são iguais antes da mudança. P: validação manual Edge/LibreWolf.
- Seeds (`rooms=12&bmAdventurePlanning=sync`, números do minimapa). `bmAdventurePuzzle=spikes&bmAdventureSpikeModel=…&bmAdventureSpikeLevel=…`: cross N1 seed 7 (1→6, reforçada), cross N1 seed 3 (1→4, coração), stripes N1/N2 seed 2 (1→5, recompensa movida), cross N2 seed 7 (1→5). `bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=…`: disparadores N1 seed 3 (1→4), N2 seed 6 (1→2).

## Sokoban e Labirintos N1/N2 — 15H.4B/C (26/12/2026), Aventura
- Critérios em `AdventureSokobanPlan.meets` e `AdventureMazePhasePlan.meets/measure` (N3/N4 sem regra: comportamento anterior). O nível do puzzle vale para recompensa e protocolo; o `analysis.level` do classificador nativo não é mais usado como nível.
- Sokoban N1: a busca gulosa resolve, nenhum empurrão afasta caixa, ≤5 linhas de caixa, ≤8 empurrões. N2: a gulosa falha, ≥4 linhas, ≥6 empurrões. Filtro `accept` opcional em `SokobanDifficulty.generate` (Tradicional não o passa).
- Labirintos: "decisão" = desvio da rota com 3+ passos (o raio 1,5 já mostra becos menores). N1: ≤1 decisão, desvio máx. ≤5. N2: ≥2 decisões, desvio máx. ≥4, rota ≥12. N2 tenta antes salas de 64+ células (lados 5–12) e cai nos tamanhos usuais (5–10).
- Amostra F1 dirigida (40 seeds): publicados N1/N2 Sokoban 39/39, canto 38/36, passagem 27/25 (antes 39, 39, 27). Medianas N1→N2: Sokoban caixas 2→3, empurrões 6→7, passos 17→23; canto rota 11→15, decisões 1→3, desvio 4→6, área 40→72; passagem rota 12→17, decisões 1→2, área 40→70.
- Sorteio natural da F1 (só N1; 100 seeds): frequências praticamente iguais; planejamento mediana 579→581 ms, p95 1282→1236 ms. N2 distribuído dirigido: p95 896→1177 ms, Labirinto de canto 20→17 de 200 vagas.
- Passagem dirigida sozinha (`bmAdventurePuzzle=maze-passage`) cai no planejamento síncrono no navegador por "mínimo de ofertas de habilidade"; igual antes da mudança.
- CA: `tests/adventure/puzzle-levels.test.js` (critérios, runtime com colisão nativa nas 3 variantes × 2 níveis, reset, revisita, travessia nos dois sentidos, Sync/Worker, adulteração, natural N1). Suíte 206 arquivos, 28 falhas iguais às anteriores. Seeds/asserções ajustadas em `equipment-delivery` (8→11), `lava-sokoban-boots` (28→44; posição = centro do tabuleiro) e `chest` (isenta baús `money:`). P: validação manual.
- Links (porta 8775; Jogar → Modo Aventura; `bmAdventurePuzzleLevel=1|2`): `seed=3&bmAdventurePuzzle=sokoban` (1→4), `seed=6&bmAdventurePuzzle=maze` (1→2), `seed=25&bmAdventurePuzzle=maze-passage` (1→2→3).

## Sorteio de nível por vaga — 15H.5 (26/12/2026), Aventura F1
- Política F1–F9 central em `AdventurePuzzleFamilySelector` (`levelPolicy`, `level(seed,fase,vaga)`); só a F1 gera. Vaga = `slot` 1..orçamento ou `extra`; independe de combate e do nível da Lyra.
- `naturalLevel=0` (preparação natural conjunta, sem `bmAdventurePuzzleLevel`) = sortear por vaga. Nível explícito continua forçado em todas as vagas, sem fallback.
- Vaga N2: todas as famílias elegíveis no N2; só se todas recusarem, nova rodada em N1, com `fallback:{from:2,attempts}` no slot (ou em `extraPuzzle`). O protocolo recalcula o sorteio e recusa nível não permitido.
- Abismo natural: N1 = faixa M+G 3–4 e 32 px; N2 = 4–7 e 24 px; baú vermelho no canto, sem inimigos próprios. `bmAdventureAbyss` dirigido mantém os parâmetros antigos (N1 clássico); `bmAdventureAbyssLevel=2` agora publica nível 2.
- CA (100 seeds padrão + 50 táticas D3, 0 erros): publicados N1/N2 = 199/60 e 140/29; fallbacks 1 e 4, todos terminando em vaga vazia (causas independentes de nível); inimigos, XP e orçamento iguais. Planejamento (mínimo de 3, alternado): padrão mediana 785→896 ms, p95 2,6→3,0 s; tática 1612→1743 ms, p95 3,4→4,2 s.
- O problema do Worker (mínimo de habilidade) é só da passagem dirigida de um puzzle; no natural o registro reserva a fonte de habilidade.
- Testes: `tests/adventure/puzzle-level-draw.test.js`. O pino de catálogo de `tests/core/adventure-flow.js` também fixa N1 (seeds anteriores à 15H.5).
