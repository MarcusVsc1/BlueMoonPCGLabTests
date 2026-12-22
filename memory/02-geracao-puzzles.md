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

H: joystick R2 reset Sokoban em contexto anterior; não reintroduzir reset dedicado na Aventura sem conferir modo. DD: evitar emboscadas na Aventura. P: divergências entre posição do grafo e layout (1/2 e 3); verificar se persistem. Referência de dependências: Venco e Lanzi, discussão histórica; não presumir que algoritmo tradicional suporta ciclos.
