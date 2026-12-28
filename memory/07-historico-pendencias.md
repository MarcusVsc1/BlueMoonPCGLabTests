# Histórico e pendências

| Marco | Registro |
|---|---|
| 11C/11D | Convergência Arcana/Erupção; animação revisada validada. |
| 12D | PathAgent e geometria; auditoria histórica 1000 seeds, 120 mapas, 33 topologias em 1000 grafos, 58/127 comparações idênticas, oito percursos preservados. |
| 14C | Sokoban e demais puzzles; Worker 14C8C e integração posterior. |
| 14E | Obstáculos e seleção conjunta; política remota 14E5C1-v1. |
| 14F.3B | Histórico de recompensas, contratos e equivalência; validação física pendente. |
| 14F.3C | Âncoras e integração nativa; poções apenas fixture. |
| 14F.3D | Certificação selecionada e correção por família, 2019/2024. |
| 14F.4B | Seleção natural funcional: chave obrigatória + alavanca local + botas (113), drenagem (55), alavanca local + botas (7); fallback após recusas (10). CA focalizada, sem campanha estatística. |
| 14F.4B.1 | CA: âncoras centrais preferidas, alavancas 113/55 dentro do puzzle, efeitos nativos preservados. Matriz de 18 vínculos, Worker Edge em 113/55/7 e dirigidos 2002/2024/2019. P: nova validação presencial. |
| 14F.4B.1R1 | 55: a camada de drenagem era anterior à dos espinhos e a regra de ±6 px recusava contatos reais no centro. Correção local e regressão por teclado no Edge. Retificação 22/12: removidas as regras 1 e 2 (célula central e pés sobre espinho), centralizada a alavanca 24×24 no sprite (inclusive 32×32) e validado contato físico da lâmina, com regressão por teclado em 55 e 2019 e testes dirigidos. Ver relatório de retificação. |
| 14F.4E | O limite fixo da primeira fase passou a uma política configurável, com compensação pelo histórico de ofertas e reserva de variedade. CA unitária; sem transições novas. Ver 03. |
| 14F.4F | A oferta do labirinto era desenhada após a máscara, e a seleção funcional podia ocupar todas as fontes materiais. Corrigidos no desenho e na seleção certificada. CA unitária; referência 113 em 03. |
| 14F.4G | Mínimo configurável de ofertas por fase, F1=1 sem mínimos em F2–F6, aplicado após o sorteio natural com escolha determinística entre elegíveis; déficit registrado sem criar puzzles/oportunidades. Preserva 50%, limite 2, vínculos, adiamento, histórico e compensação. CA unitária; seed 6 em 03. |
| 14F.5 | 23/12: certificação integrada sem falhas no escopo de 100 planos naturais de F1, 10 repetições determinísticas, 5 equivalências sync/Worker em Node e regressão Tradicional. Déficit esperado da seed 1076: única fonte material vinculada à alavanca obrigatória. Ver `C:\sokoban\BlueMoon_Aventura_14F5_relatorio.md`. |
| 14F.5R1 | 23/12: a proposta de alavanca que ocupava a única fonte da 1076 passou a ser recusada. O fallback certificado mantém o orçamento e reserva a habilidade nos espinhos. Sem fonte elegível o plano não publica; a 113 preserva os dois vínculos obrigatórios. CA focalizada local e sync/Worker; P: validação manual. |
| 14F.5R2 | 23/12: recertificada a amostra original, 100/100 fases com oferta, zero violações, 10/10 determinísticas e 5/5 equivalentes sync/Worker. Só a seed 1076 mudou a composição/recompensa; a amostra não ampliou e não houve gameplay no navegador. Ver `C:\sokoban\BlueMoon_Aventura_14F5R2_relatorio.md`. |
| Encerramento 14F / inventário 15A | 23/12: 14F encerrada com a 14F.5R2. O mínimo por fase é estrutural para publicar (F1=1; demais fases sem mínimo). Inventário 15A por leitura do checkout, sem implementação ou testes. |
| 15B.1 | 23/12: passagem do mímico usa reserva, partição e resolução nativa sem prêmio; compartilha o ticket com canto. CA focalizada N1–N4, revisita, mínimo de F1 e equivalência sync/Worker na seed 1012. P: validação manual; ver 02. |
| 15B.2 | 23/12: barreiras alternáveis (canto/passagem) na Aventura F1; inimigos internos dentro do elenco do mapa; canto aceita chave/botas/alavanca. CA focalizada; seeds anteriores mudam de composição. P: validação manual, Edge/LibreWolf; ver 02. |
| 15B.3 | 24/12: disparadores hostis (canto/passagem) na Aventura F1; guardiões no elenco do mapa; canto sem inimigos e sem alavanca. CA focalizada. P: validação manual, Edge/LibreWolf; ver 02. |
| Melhoria futura (15B.2) | Barreiras alternáveis: refinar a proporcionalidade entre complexidade visual e lógica (um acionamento pode baixar 4 de 6 portões; botões ignorados pela solução). Comportamento nativo; não alterar sem decisão. |
| 15C | 24/12: baús vermelho/cinza na Aventura; 4 equipamentos fixos (temporários de teste) fora do fluxo normal, só em `bmAdventureEquipment=demo`; política definitiva de distribuição pendente. CA focalizada (`chest.test.js`). P: validação manual; golpe de abertura em espinhos/disparadores fora do certificado. Preexistentes vistos: `spike-runtime` falha em `recompensas` (poções em dobro); `functional-selection` sem flags. |
| 15C.1 | 24/12: 15C validada manualmente (mecânicas aprovadas; proporção e sobreposição não). Baú a 70%, some após 1 s + fade de 400 ms, sólido até o fim. CA focalizada; P: validação manual. |
| 15C.1 aprovada | 24/12: validação manual em runtime pelo usuário. |
| 15D.1 | 24/12: provocação por dano na Aventura; CA focalizada. P: validação manual. 15D.2 aprovada no planejamento (04), não implementada. |
| 15D.1 aprovada | 24/12: validação manual em runtime pelo usuário. |
| 15D.2 | 24/12: chegada segura e primeira visita a 50%; CA focalizada. P: validação manual. |
| 15D.2 aprovada | 24/12: validação manual em runtime; necromante e investida do diabinho decididos (04). |
| 15D.3 | 24/12: travamento do escudeiro em quinas corrigido; CA focalizada. P: validação manual. |
| 15E.1 | 24/12: sprites de equipamento e grimório; CA focalizada. P: validação manual. |
| 15E.1.2 | 24/12: bota antilava disponível pela regra da origem, sem exigir lava vista; CA focalizada. P: validação manual. |
| 15E.1.3 | 24/12: baús centralizados e sprite por categoria (inclusive bota antilava); CA focalizada. P: validação manual. |
| 15E.1.4 | 24/12: tesouros 1,5× maiores (só visual); CA focalizada. P: validação manual. |
| 15E.2A | 24/12: infraestrutura monetária (saldo, moedas, HUD, demo); sem distribuição. CA focalizada. P: validação manual. |
| 15E.2B | 24/12: drops monetários de inimigos e poções de elite; sem corações de Mana de inimigos. CA focalizada. P: validação manual. |
| 15E.2C | 24/12: dinheiro em tesouros opcionais e puzzles de canto. CA focalizada. P: validação manual. |
| 15E.3A | 24/12: auditoria de atributos (ver 04) e decisões do catálogo (ver 01). Sem código. Atributos iniciais decididos (01). P: validar velocidade 100% em travessia; revisar Destreza, defesa, físico x mágico, XP de puzzle e descarte de equipamento. Catálogo aguarda discussão. |
| 15E.3C | 24/12: catálogo básico, base natural e slots vazios (ver 04). CA; M: validada pelo usuário em runtime. |
| 15E.3C.1 | 24/12: sprites de categoria no menu (ver 04). CA; P: validação manual. |
| 15E.4A | 24/12: plano de equipamentos F1 (ver 04). CA. P: mínimo atingido em só 37% no padrão; 15E.4B materializa. |
| 15E.4A.1 | 24/12: auditoria de fontes F1 (ver 04). Aprovado. |
| 15E.4A.2 | 24/12: puzzle de canto extra na F1 (ver 04). CA; 15E.4B feita. |
| 15E.4B | 24/12: equipamentos entregues pelos puzzles (ver 04). CA; P: validação manual. |
| P: spike-runtime | Falha `recompensas` (duas poções onde o teste espera uma item): anterior e sem relação com as botas. |
| P: navegação | Pequenos retrocessos de outros inimigos no desvio BFS: observados, fora de escopo. |
| P: seed 28 (dif. 3) | `Environmental lava: invalid site` ao entrar na dungeon, também sem a 15D.2. |

- Validar manualmente cenários 2002, 2019 (duas modalidades), 2024, poções/roleta; áudio, fade, joystick e browsers normais.
- Campanha ampla 14F.3A não repetida; falhas históricas não reclassificadas. Fonte Medieval2/OldeEnglish.ttf e faixa na moldura LibreWolf headless observadas anteriormente; verificar antes de atribuir regressão.
- Conferir estado de escudeiro elite, diabinho, tempo de reanimação e divergência grafo/layout; histórico não comprova que continuam abertos.
- Conferir expansão multifase, drops naturais de poção, balanceamento de recompensas, chefes, NPCs, narrativa. Não marcar implementados por existirem em brainstorming.
- Instalador histórico: erro arquivo já existe AdventureCombatTelemetry.js; conferir antes de repetir. Relatórios não devem ir à pasta do jogo.

## Seeds históricas para investigação
3166231 Path N3 permissivo; 3166233 primeira carga travou; 1/2/3/8 pré-patch; 420 relatório; 1028 mímico N4. Não presumir reprodução em versões/configurações diferentes.

## Causas de regressão a não repetir
- 14F.3D: `AdventureRewardRuntime.tagPuzzle` confundia poção com coração; correção usa catálogo existente e categoria consumível. Não criar outro catálogo paralelo.
- 14F.4B.1R1: regras 1 e 2 (célula central obrigatória e pés sobre espinho central) foram introduzidas sem pedido e removidas em 22/12. Para espinhos, só o contato físico da lâmina com os pixels visíveis conta; golpe de célula vizinha pode acionar e golpe recusado não consome cooldown.
- Alavanca 32px deslocada 4 px para esquerda/cima: `desenharAlavanca` e `leverRects` devem centralizar o quadro 24×24 em `(s.x, s.y)`, sem usar `w/2` do sprite.
- Alavanca invisível quando y coincidia com Lyra: verificar ordenação/renderização, não deslocar arbitrariamente o mecanismo.
- Âncora (2,11) dos espinhos de 2019 rejeitada; (10,13) certificada. Não transformar coordenada de fixture em regra global.
- Drenagem 2024 dependia indevidamente de chegar ao objetivo dos espinhos; corrigida por família, não por seed. Ver 03.
- A coexistência buracos + chave/lava foi certificada no plano e na publicação Worker da seed natural 113. P: percurso presencial e estabilidade do servidor HTTP usado pelo jogador.
| 15E.4B.1 | 24/12: conclusão do puzzle separada da aquisição (ver 04). CA; P: validação manual. |
| 15E.4B.2 | 24/12: barreiras concluem na abertura do baú (ver 04). CA; P: validação manual. Alavanca de dreno no alvo também conclui. |

## Auditoria integrada da F1 — 15E.4C (24/12/2026; observações, não decisões)
Amostra: 300 seeds padrão (299 geraram) e 150 D3 tática; sem jogo humano; distâncias ignoram trancas.
- Padrão: 6,1 mapas; 2,8 puzzles; habilidades 1 (90%) ou 2 (10%); convencionais 0/1/2 = 27%/72%/0,3%; funcionais (botas antilava + Lâmina lunar) 19%; sem equipamento 8%.
- $ por exploração completa: média 29, mediana 30, 9–100 (baús 14, inimigos ~13 esperado, puzzles 2). Poções 0,1/fase; corações colocados 1,8. XP 510–850, nível final 4–5.
- 45% dos mapas sem recompensa alguma; 70% das recompensas de habilidade/equipamento fora do caminho curto até a saída.
- Problemas: seed 263 (D3: 28) não entra na dungeon (lava "invalid site", já no HEAD); mínimo de 1 equipamento falha em 8% (fontes usadas por habilidades); extra de 20% quase nunca vira 2º convencional (1 de 46).
- Em aberto (usuário): Lâmina lunar (item de teste, +12 ataque e +5 destreza) deve sair em partidas naturais?

## Diagnóstico da falha de lava — 15E.4D (24/12/2026; sem correção aplicada)
- Seeds 263 (padrão) e 28 (D3): mesma causa, já no HEAD. Botas antilava do Sokoban (`reward-optional`) usam a âncora de entrega (matriz publicada, piso após resolver); `certifyPhase.site()` testa a matriz permanente, onde o tile é parede interna do tabuleiro (6). A exceção escapa na avaliação de um candidato e aborta a busca.
- Correção B aprovada e aplicada (24/12): `AdventureLavaPhasePlan.validate` certifica o mapa do Sokoban das botas com a matriz publicada, só nessa prova. 263 gera sem lava; 28 gera com botas no Sokoban. 448 de 448 outros planos (300 padrão + 150 D3) idênticos. CA: `lava-sokoban-boots.test.js`; Edge Sync=Worker, coleta e travessia. P: validação manual.
- Pendências p/ 15E.4E: Lâmina lunar, mínimo de equipamento, extra de 20%. Sem tratamento genérico de exceções na busca (não pedido).
| 15E.4E | 24/12: lava rara, Lâmina lunar removida, tesouro cercado integrado (ver 04). CA; P: validação manual e revisão das fontes de equipamento. |
| 15E.4E.1 | 25/12: lava ambiental reintegrada (ver 04). CA; P: validação manual; 15E.4F revisará fontes de equipamento. |
| 15E.4E.2 | 25/12: queda nos buracos dos disparadores e dano de 10% (ver 04). CA; P: validação manual. 15E.4E.1 validada manualmente pelo usuário. |
| 15E.4F.1 | 25/12: arena opcional dirigida (ver 04). CA; P: validação manual. 15E.4E.2 validada manualmente pelo usuário. |
| 15E.4F.1.1 | 25/12: necromante voltado para baixo. 15E.4F.1 validada manualmente na seed 9. CA; P: validação manual. |
| 15E.4F.1.2 | 25/12: entrada desobstruída e inimigos externos suspensos durante a arena. CA; P: validação manual; 15E.4F.2 não iniciada. |
| 15E.4F.2 | 25/12: auditoria de integração natural da arena (ver 04). PD: política, limite de paredes e canto extra aguardam decisão. |
| 15E.4F.2.1 | 25/12: arenas naturais integradas (ver 04). CA; P: validação manual. 10% de células alteradas (erguidas + removidas) e quantitativos aprovados pelo usuário (DD F1). |
| 15E.4F.2.2 | 25/12: animação de repouso dos externos à arena. CA; validada manualmente pelo usuário. Arenas e equipamentos da F1 encerrados. |
| 15F.1 | 25/12: auditoria do abismo, sem código. PD: decisões de implementação aguardam o usuário. Gelo não iniciado. |
| 15F.2 | 25/12: abismo de canto dirigido (ver 02). CA; P: validação manual. Passagem, N2+, sorteio natural e gelo não iniciados. |
| 15F.2 (correção) | 25/12: espaçamento na arena (ver 04). CA; M em 25/12; separação assimétrica para escudeiro/necromante é possibilidade futura (ver 04), não implementar sem autorização; `enemy-crowd`/`enemy-spacing` com simulacro sem `withPlayerApproach`. |
| 15F.3 | 25/12: abismo de passagem dirigido (ver 02). CA; P: validação manual. Arenas (espaçamento) validadas (M). |
| 15F.4 | 25/12: abismo no sorteio natural (ver 02). CA; 15F.2/15F.3 validadas (M); P: validação manual da 15F.4. Seeds fixas de testes antigos atualizadas (composição mudou); fixture `pinPreBarrierFamilies` passa a excluir o abismo. Falhas anteriores sem correção: `functional-selection`, `spike-runtime`, `reward-browser` e testes de portal/HUD que exigem argumento. |
| 15G.1 | 25/12: auditoria de progressão da F1, sem código nem testes alterados (ver 04). Puzzles sem XP (CA). P: decisões do usuário sobre XP do elite e Ultimate por puzzle; validação humana do ritmo. Scripts temporários fora do repositório. |
| 15G.2 | 25/12: XP por espécie, elite 200%, HP perdido preservado em nível/ponto e puzzles sem XP/Ultimate (ver 04). CA: 61 suítes afetadas, 60 ok e `consolidation` preexistente; teste novo `xp-balance`; 100+50 seeds comparadas; 5 links no Edge headless sem erro. P: validação manual. |
| 15H.1 | 25/12: auditoria geométrica do Abismo, sem código nem testes alterados (ver 02); pesos de nível por fase registrados (01). P: decisões do usuário sobre métrica/faixas, lado 5 e inimigos. Scripts temporários fora do repositório. |
| 15H.2 | 25/12: N1/N2 geométricos do Abismo, só dirigidos (ver 01 e 02). CA: `abyss-geometry` novo, abyss canto/passagem/natural, `abyss/refactor`, arena-natural e planos de barreira/mímico/equipamento ok; `functional-selection` falha igual antes e depois (preexistente, `boots-duelist`≠`skill-choice`); 21 links no Edge headless, um erro transitório em `MirrorRoomPlanner` no primeiro carregamento, não reproduzido em 4 recargas. P: validação manual; sobreposição N1/N2 em 4; descarte da passagem dirigida pelo mínimo de habilidade; N3/N4 e 75/25. |
| 15H.2.1 | 25/12: M: N1×N2 pouco diferentes. Auditoria de largura sem código nem testes alterados (ver 02); protótipos visuais só em pasta temporária. P: decisões do usuário; validação humana de qualquer largura. |
| 15H.2.2 | 25/12: largura variável do Abismo dirigido, queda nos pés, arte alinhada e diagnóstico (ver 01 e 02). CA: `abyss-surface` novo. P: validação manual; larguras não aprovadas. |
| 15H.2.3 | 26/12: M: 15H.2.2 validada (dificuldade por largura; queda pelos pés). Bordas orgânicas do Abismo, só desenho (ver 02), com CA. P: validação estética. |
| 15H.3 | 26/12: M: 15H.2.3 aprovada. Auditoria de dificuldade das sete famílias restantes, sem código nem testes alterados (ver 02). P: sorteio de nível por puzzle, atalho do baú em Espinhos X/listras, Disparadores de passagem N2 (6/20), critérios de Sokoban/Labirinto. |
| 15H.4A | 26/12: X fora do sorteio natural da Aventura; atalho do baú/coração eliminado nas listras; cruz original e isenta por decisão; certificado de salas com dimensão par corrigido; disparadores de canto certificam o acesso ao baú (ver 02), com CA. P: validação manual; 15H.4B–15H.6 (ver 01). |
| 15H.4B/C | 26/12: N1/N2 de Sokoban e dos Labirintos (ver 02), com CA e Edge headless; M: validadas em runtime pelo usuário. P: certificação dos Disparadores de passagem (futura, não bloqueia). |
| 15H.5 | 26/12: sorteio natural de nível por vaga na F1 e Abismo N1/N2 integrado (ver 02), com CA. P: validação manual; depois 15I (decoração) e 15J (chefe da F1); 15H.6 dispensada; gelo e afinidade temática adiados. |
| 15H.6B | 26/12: prólogo e sistema de mensagens no Aventura (ver 04), com teste novo e Edge headless. M (usuário, 27/12): validada em runtime e aprovada; commit 938ce7d. |
| 15I.1 | 27/12: decoração procedural por HSWFC no Aventura F1 (ver 02), desligada por padrão, com dois testes novos, Edge headless e pranchas em `BlueMoon-comparacoes\15I.1`. Usuário (27/12): estética não aprovada; HSWFC preservado. |
| 15I.2 | 27/12: investigação e protótipos da materialização arquitetônica (ver 02), em `architecture-lab.html`, fora do jogo; pranchas em `BlueMoon-comparacoes\15I.2`. M (usuário, 27/12): validada em runtime; aprovados D com teto de 6 linhas e material 1. |
| 15I.2B | 27/12: arquitetura integrada como padrão da F1 do Aventura (ver 02), com teste novo, Edge headless e pranchas em `BlueMoon-comparacoes\15I.2B`; seeds de testes trocadas porque a reserva muda o conteúdo por seed. P: validação manual; 15I.4 e 15J não iniciadas. |
| 15I.3 | 27/12: decoração reformulada (ver 02), desligada por padrão; suíte com 214 arquivos e as mesmas 28 falhas conhecidas, Edge headless e pranchas 01–10 em `BlueMoon-comparacoes\15I.3`. M (usuário, 27/12): direção artística aprovada em runtime; ressalva na transparência. |
| 15I.3B | 27/12: transparência por cobertura real do corpo de Lyra e escadarias de cenário (`Inside_A5`) com tapetes contínuos (ver 02), sem commit, decoração ainda desligada por padrão. Suíte com 216 arquivos e as mesmas 28 falhas conhecidas (`shield-navigation` estourou o limite de tempo sob carga e passou isolado); Edge headless e pranchas 01–09 em `BlueMoon-comparacoes\15I.3B`. M (usuário, 27/12): direção artística satisfatória; ressalva no topo das colunas redondas. |
| 15I.3B.1 | 27/12: topo elíptico completo nas colunas redondas independentes (ver 02), sem commit. Só testes de decoração, oclusão e transparência; prancha em `BlueMoon-comparacoes\15I.3B.1`. M (usuário, 27/12): validada em runtime; decoração procedural da Fortaleza aprovada. |
| 15I.4 | 27/12: decoração ligada por padrão; antessala fixa da Fortaleza com portão no lugar da escada (ver 02 e 04), sem commit. Suíte com 217 arquivos e as mesmas 28 falhas conhecidas (dois testes de abismo ajustados à recusa no portão e reexecutados isolados); Edge headless com teclas reais. Pranchas 01–09 e GIF em `BlueMoon-comparacoes\15I.4`. P: validação manual. Próxima etapa: 15J, chefe da F1 (não iniciada). |
| 15J | 27/12: sistema de chefes e Talos (ver 02, 04 e 05), sem commit. M (usuário, 27/12): 15I.4 validada. Suíte com 217 arquivos: as mesmas 28 falhas conhecidas, conferidas contra uma cópia anterior à 15J; seis testes que cruzavam direto para a fase 2 passaram a atravessar as salas do chefe. `boss.test.js` novo; Edge headless a cerca de 180 FPS. Capturas dirigidas em `BlueMoon-comparacoes\15J`. P: validação manual, HP, diálogo, sons e balanceamento. |
| Moldura das mensagens | 27/12: correção pontual em `MessageWindow.js` (ver 04), sem commit; Edge headless no prólogo e no diálogo de teste de Talos. P: validação visual. |
| 15J.1 | 27/12: refinamento de Talos, recolor, diálogos definitivos e moldura das mensagens (ver 04), sem commit. M (usuário): mecânicas e duração com 1.200 HP aprovadas. `boss.test.js` e nove testes relacionados passam; Edge headless e capturas em `BlueMoon-comparacoes\15J.1`. P: validação manual; causa da morte no Aventura em etapa separada. |
| Música da Fortaleza | 28/12: `dungeon 1.ogg` por temática da fase (ver 04), sem commit. `phase-music.test.js` passa; áudio real conferido em Edge headless. P: validação auditiva. |
| Decoração da Fortaleza 2 | 28/12: salão do trono e biblioteca (ver 02), sem commit; `furniture.test.js`, suíte de 221 arquivos com as mesmas 28 falhas conhecidas, Sync=Worker no Edge headless e capturas em `BlueMoon-comparacoes\Decoracao-Fortaleza-2`. P: validação visual e em runtime. |
| Resultados da fase | 28/12: estatísticas por fase, tela de resultados e remoção do corredor de saída (ver 04 e 05), sem commit. `phase-results.test.js` novo; fluxo real no Edge headless; capturas em `BlueMoon-comparacoes\Resultados-Fase`. M (usuário, 28/12): aprovada. |
| Causa da morte | 28/12: registro no golpe fatal e nomes definitivos dos ataques de Talos (ver 04 e 05), sem commit. `death-cause.test.js` novo; capturas em `BlueMoon-comparacoes\Causa-da-Morte`. Suíte com 223 arquivos: as mesmas 28 falhas conhecidas (três testes longos estouraram o tempo com a máquina cheia e passaram isolados); Edge headless. P: validação manual. |
| 15K.1A | 28/12: laboratório visual do Refúgio Astral (ver 02 e 05), fora do jogo, sem commit. Teste Node e Edge headless; pranchas em `BlueMoon-comparacoes\15K.1A`. M (usuário, 28/12): pranchas 11 e 12 aprovadas. |
| 15K.1B | 28/12: Refúgio Astral integrado ao fluxo normal (ver 02, 04 e 05), sem commit; o interlúdio antigo saiu de `AdventureBossRooms`. `refuge.test.js` novo; `boss`, `phase-music` e `phase-results` atualizados para a sala e a música novas. Edge headless com teclado e controle simulado; pranchas e vídeo em `BlueMoon-comparacoes\15K.1B`. M (usuário, 28/12): aprovada em runtime, com ressalva da escala da HUD (15K.1B.1). P: destinos reais; conteúdo de Aion (15K.2+). |
| 15K.1B.1 | 28/12: HUD do Refúgio na escala da convencional, com as mesmas funções de desenho, sem commit. Seção `HUD` em `refuge.test.js`; faixa convencional idêntica pixel a pixel. Comparações em `BlueMoon-comparacoes\15K.1B.1`. M (usuário, 28/12): aprovada em runtime. |
| 15K.2 | 28/12: memória persistente de Aion, sem commit (ver 02, 05 e 10). `aion-memory.test.js` com 62 casos e seis Partidas no mesmo perfil; Edge headless com duas sessões do navegador. P: validação manual; conteúdo dos diálogos (15K.3); evento de vitória da campanha. |
| 15K.3 | 28/12: conversa com Aion, sem commit (ver 01, 02, 04 e 05). `aion-dialogues.test.js` novo; `refuge` e `phase-results` passaram a usar uma visita sem diálogo automático. `bmRefugeTalk` e `converse` removidos (substituídos pelo menu real). Edge headless com teclado, controle simulado e duas sessões; capturas em `BlueMoon-comparacoes\15K.3`. M (usuário, 28/12): aprovada. |
| 15K.3.1 | 28/12: diálogos automáticos de Aion sem cancelamento; D02 no primeiro reencontro ainda não concluído; D03 desde o primeiro reencontro, sem commit (ver 02). Testes direcionados e Edge headless. P: validação manual. |
| 15L | 28/12: Vesper, segundo chefe da F1 (ver 02, 04, 05 e 10), sem commit. `boss-vesper.test.js` novo; `boss.test.js` fixa Talos e o sorteio espera os dois. Suíte com 228 arquivos: as mesmas 28 falhas conhecidas (`abyss/refactor`, `mirrors/refactor` e `abyss-surface` estouraram o tempo com a máquina ocupada e passaram isolados). Edge headless sem erros no console; pranchas e vídeos em `BlueMoon-comparacoes\15L`. M (usuário, 28/12): batalha e Grande Farsa aprovadas; faltava aviso antes dos disparos em movimento (15L.1). |
| 15L.1 | 28/12: aviso visual de 500 ms em Presas do Engano (ver 04), sem commit. Seção `presas-aviso` em `boss-vesper.test.js`; `boss-vesper` e `boss` passam; Edge headless nas duas etapas, sem erros no console. M (usuário, 28/12): aprovada. |
| 15K.4A | 28/12: auditoria econômica da F1, sem código nem testes alterados (ver 04). 760 fases geradas, cinco partidas em Node, Edge headless; 14 testes existentes passam. Relatório em `BlueMoon-comparacoes\15K.4A`. P: decisões de preço (15K.4B). |
| 15K.4A.1 | 28/12: auditoria da integração dos elites, sem código nem testes alterados (ver 04). Geração real em 14 configurações, 19 suítes existentes passam. Ativação decidida na 15K.4A.2. |
| 15K.4A.2 | 28/12: elites naturais no jogo normal e recompensa ouro garantido + 20%/20% poção (ver 04), sem commit. Edge headless com Worker, seeds 1, 5 e 9. M (usuário, 28/12): aprovada. |
| 15K.4A.2.1 | 28/12: seis espécies e composição tática no jogo normal e nas arenas (ver 04), sem commit. Quatro testes adaptados ao novo padrão e dois ampliados. M (usuário, 28/12): aprovada. P: sobreposição rara na arena D3 (seeds 27 e 33). |
| 15K.4A.3 | 28/12: auditoria econômica atualizada da F1, sem código nem testes alterados (ver 04). 400 seeds pareadas, oito partidas completas em Node; sem navegador. Relatório em `BlueMoon-comparacoes\15K.4A.3`. P: decisões de preço (15K.4B). |
| 15K.4B | 28/12: política comercial da loja aprovada integralmente pelo usuário (ver 04). Só decisão, sem código. |
| 15K.5 | 28/12: loja de Aion (ver 04, 05 e 10), sem commit. `aion-shop.test.js` novo; `aion-dialogues` adaptado ao menu de três opções. Edge headless com teclado e controle simulado; capturas em `BlueMoon-comparacoes\15K.5`. P: validação manual, LibreWolf e controle físico. |
| 15K.5.1 | 28/12: confirmação de consumíveis e chaves por fase (ver 03 e 04), sem commit. Testes em `aion-shop` e `phase-results`; Edge headless com teclado e controle simulado; capturas em `BlueMoon-comparacoes\15K.5.1`. M (usuário, 28/12): validada em runtime. |
| 15K.6 | 28/12: aprimoramento de equipamentos e novos bônus do catálogo (ver 04 e 05), sem commit. Seções F a I em `aion-shop.test.js`; `equipment-catalog` e `aion-dialogues` atualizados. Edge headless com teclado e controle simulado; capturas em `BlueMoon-comparacoes\15K.6`. M (usuário, 28/12): validada em runtime. P: LibreWolf e controle físico. |
| 15K.6.1 | 28/12: a interação manual com Aion só olhava alcance e posição; passa a exigir Lyra voltada para ele. `refuge.test.js` abria o menu ao lado, olhando para cima: corrigido para a regra nova. P: validação manual. |
