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
