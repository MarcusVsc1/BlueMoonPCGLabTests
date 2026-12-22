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

## Pendências verificáveis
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
