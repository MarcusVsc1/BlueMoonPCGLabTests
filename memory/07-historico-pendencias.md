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
