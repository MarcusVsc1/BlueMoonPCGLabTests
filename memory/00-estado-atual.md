# Estado em 22/12/2026

## Convenções
**VM** = validação manual relatada pelo usuário; **CA** = certificação automatizada; **DD** = decisão de design; **P** = pendência; **EXP** = hipótese experimental; **H** = histórico, conferir vigência.

## Duas bases distintas
- GitHub consultado em leitura: `main`, commit `731cc3af659f8746b8f1ad677e3677cf14bf6a0a` (17/12).
- Local verificado: `85a6acc` (memória), sobre `777fde0` (14F.3D); 14F.4B, 14F.4B.1, 14F.4B.1R1 e a retificação R1 (remoção das regras 1/2 e centralização da alavanca) na árvore de trabalho, sem commit/push.
- CA: espinhos e labirintos de canto disponibilizam recompensas originais e substitutas desde montagem. Sokoban, espelhos e mímico mantêm resolução nativa. Labirinto de passagem sem recompensa material.
- CA: correção da seed 2024 (drenagem) e 2019 (alternância); alavanca só altera terreno por espada. Sem conclusão artificial por travessia.
- P: validação presencial de áudio, aparência, joystick, Edge/LibreWolf normais. Campanha ampla 14F.3A não repetida; testes focalizados passaram. Usuário indicou que aparentemente o problema dos espinhos foi resolvido, não equivale à certificação física completa.
- CA: 14F.4B vincula recompensas funcionais a puzzles existentes na primeira fase da Aventura padrão. Seeds 113, 55 e 7 equivalentes em sync/Worker; seed 10 exercitou a alternativa após recusas. Ver 03, 07 e `C:\sokoban\BlueMoon_Aventura_14F4B_relatorio.json`.
- CA: 14F.4B.1 prefere âncoras centrais para espinhos e espelhos; corrige as alavancas de 113/55 e a entrega animada de espelhos. As duas seeds mantiveram os vínculos naturais; foram testadas com Worker no Edge. Ver `C:\sokoban\BlueMoon_Aventura_14F4B1_relatorio.json`.
- 14F.4B.1R1 (retificada em 22/12): renderização da drenagem acima dos espinhos, centralização do sprite/hitbox 24×24 no sprite (inclusive 32×32) e acionamento apenas por contato físico da lâmina nativa com os pixels visíveis da alavanca; regras de célula central e pés sobre espinho central foram removidas por decisão explícita. Ver `C:\sokoban\BlueMoon_Aventura_14F4B1R1_retificacao_relatorio.json` e o relatório R1 original.
- P: validação presencial e demais recompensas naturais (poções, corações, habilidades e seu balanceamento). Não iniciar automaticamente.

## Índice
- 01: visão e decisões de design
- 02: geração e puzzles
- 03: obstáculos e recompensas
- 04: combate, progressão e UX
- 05: arquitetura e testes
- 06: planejamento e pesquisa
- 07: histórico e pendências
- 08: fontes e manutenção

## Revisão 2 da memória — 22/12/2026
Revisão documental orientada à redução de retrabalho no OpenCode/Codex. Era anterior à implementação local da 14F.4B.
- 09: fluxo de trabalho e leitura seletiva
- 10: matriz de contratos e regressões
- 11: protocolo incremental de manutenção e passagem de contexto
- 12: histórico desta revisão
