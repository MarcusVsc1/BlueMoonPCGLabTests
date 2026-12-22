# Visão do jogo

- DD: preservar modo Tradicional, originalmente roguelike de puzzles; Aventura é Action Roguelike centrado na evolução de Lyra. Puzzles complementam combate e exploração, não devem dominar a progressão.
- DD: tema independente da dificuldade. Identidades geométricas reutilizáveis entre temas, não uma geometria exclusiva por sala. Fortaleza e ruínas percebidas como semelhantes; santuário e cavernas mais distintos.
- DD/VM: antessala inicial segura padronizada fora do grafo; primeiro mapa verdadeiro contém inimigos. Deslocamento entre mapas da mesma fase; sem retorno entre fases. Escadas espelhadas: descida à direita, subida à esquerda (VM). Não fixar âncoras sempre à direita.
- DD: Lyra ressuscita; confronto com Bruxa é invariante narrativo. Algoritmo sorteia premissas (motivações, moralidades, tom); IA contextualiza, não escolhe regras nem altera estado mecânico. Motivações absurdas são legítimas. Não persistir textos gerados pela IA; contexto temporário durante partida. A revisão 2 do design substitui manifesto/cache permanente proposto anteriormente.
- DD: NPC por fase para loja e narrativa; montagem/desmontagem de itens por área e explicação pela IA; NPC narrativo após chefe. Implementação não confirmada nesta síntese.
- EXP: formas da Bruxa, atos, revelações a cada vitória, final autoral, fragmentos narrativos, puzzles de dedução/persuasão. Quantidades e condições ainda abertas. Não tratar exemplos de 3/5/7 fases como requisitos.
