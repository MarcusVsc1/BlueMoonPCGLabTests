# Visão do jogo

- DD: preservar modo Tradicional, originalmente roguelike de puzzles; Aventura é Action Roguelike centrado na evolução de Lyra. Puzzles complementam combate e exploração, não devem dominar a progressão.
- DD: tema independente da dificuldade. Identidades geométricas reutilizáveis entre temas, não uma geometria exclusiva por sala. Fortaleza e ruínas percebidas como semelhantes; santuário e cavernas mais distintos.
- DD/VM: antessala inicial segura padronizada fora do grafo; primeiro mapa verdadeiro contém inimigos. Deslocamento entre mapas da mesma fase; sem retorno entre fases. Escadas espelhadas: descida à direita, subida à esquerda (VM). Não fixar âncoras sempre à direita.
- DD: Lyra ressuscita; confronto com Bruxa é invariante narrativo. Algoritmo sorteia premissas (motivações, moralidades, tom); IA contextualiza, não escolhe regras nem altera estado mecânico. Motivações absurdas são legítimas. Não persistir textos gerados pela IA; contexto temporário durante partida. A revisão 2 do design substitui manifesto/cache permanente proposto anteriormente.
- DD: NPC por fase para loja e narrativa; montagem/desmontagem de itens por área e explicação pela IA; NPC narrativo após chefe. Implementação não confirmada nesta síntese.
- EXP: formas da Bruxa, atos, revelações a cada vitória, final autoral, fragmentos narrativos, puzzles de dedução/persuasão. Quantidades e condições ainda abertas. Não tratar exemplos de 3/5/7 fases como requisitos.

## Equipamentos da Aventura — DD (usuário, 24/12/2026, 15E.3A)
- Quatro slots: Espada, Tronco, Botas, Bracelete. Lyra começa com espada comum +0 de ataque próprio baixo; os outros três vazios. Atributos absolutos efetivos iniciais preservados; percentuais normalizados (abaixo).
- Atributos fixos por item (sem sorteio). Raridades: comum, incomum, raro, épico, lendário; raridade imutável (inicialmente).
- Aprimoramento +0 a +3, referência aditiva 100/115/130/145%; valores de cada nível predefinidos no catálogo; aprimoram atributos, não efeitos especiais.
- Efeitos especiais: possíveis em épicos, obrigatórios em lendários; equipamentos funcionais são exceção à regra por raridade.
- Orçamento relativo de poder: 100/130/170/220/280% (referência de balanceamento, não multiplicador automático).
- Catálogo inicial: 48 itens, 12 por slot (3 comuns, 3 incomuns, 3 raros, 2 épicos, 1 lendário), incluindo a espada inicial. Comuns e incomuns (24) implementados na 15E.3C; raros, épicos, lendários e distribuição não autorizados.

### Atributos iniciais e espada comum — DD definitiva (usuário, 24/12/2026, pós-15E.3A)
Substitui propostas anteriores incompatíveis (preservar só o ataque; percentuais atuais; espada com Destreza). Implementada na 15E.3C (ver 04).
- Natural: HP 105, ataque físico 21, ataque mágico 23, defesa 15, mana 50, velocidade 100%, Destreza 100%, redução de recarga 0%.
- Espada comum inicial: somente ataque físico, +0 8, +1 9, +2 10, +3 12 (nível 1 total: 29). Demais slots vazios.
- A redução dos percentuais iniciais (velocidade 110→100, Destreza 120→100, recarga 5→0) é intencional: não compensar por outros mecanismos.
- Validação futura obrigatória: velocidade inicial de 100% compatível com puzzles de travessia, seus agentes e certificados.
- Revisar depois, sem corrigir agora: saturação prática da Destreza; impacto baixo da defesa; relação dano físico x mágico; puzzles não concedem XP de fato; equipamento substituído é descartado.
