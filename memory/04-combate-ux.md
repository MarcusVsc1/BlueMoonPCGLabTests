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
