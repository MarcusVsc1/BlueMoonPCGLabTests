# Matriz de contratos e regressões

Checklist derivado de 01–07; não substitui os detalhes desses documentos. Status conforme 00. Os testes abaixo são critérios recomendados, não novas certificações.

| Área | Invariante | Verificação / erro a evitar |
|---|---|---|
| Modos | Tradicional preservado | Testar fluxo afetado em ambos; não aplicar regras exclusivas de Aventura globalmente |
| Geração | Sem âncoras fixas artificiais; aproveitar regiões naturais | Diversidade, conectividade e dependências; não introduzir MCTS para avaliar espaço |
| Grafos | Ciclos não podem permitir bypass obrigatório | Verificar caminhos alternativos e dependências, não apenas rota principal |
| Antessala | Segura e fora do grafo | Primeiro mapa verdadeiro tem combate; não contabilizar antessala como nó |
| Espinhos / maze canto | Recompensa original ou substituta disponível na montagem | 2019 e 2024; contato com objetivo não é evento artificial de conclusão |
| Sokoban / espelhos / mímico | Entrega pelo ciclo nativo | Antes/depois de resolver, saída e revisita; não generalizar montagem imediata |
| Labirinto de passagem | Sem recompensa material na 14F.3D | Não confundir com labirinto de canto |
| Recompensas | Disponibilidade ≠ aquisição | Chave coleta, bota equipar, alavanca acionamento válido; sem duplicação nem coração intermediário |
| Habilidades da Aventura | Sorteio natural 50%; mínimo estrutural configurável por fase (F1=1; F2–F6 sem mínimo); limite, compensação e adiamento preservados | Candidato e fallback abaixo do mínimo são recusados antes da publicação; no plano válido, completar a oferta após o sorteio e respeitar vínculos e orçamento. Seeds 1076 e 113 na 14F.5R1 |
| Âncoras | Dentro da reserva certificada e sem bloquear passagem | 2019 (10,13), 2024 (12,15 na 14F.4B.1) são evidências dirigidas, não constantes globais |
| Alavanca | Mesmo mapa, acionamento por espada; nos espinhos, apenas contato físico da lâmina com os pixels visíveis da alavanca | Testar caminhada e ataque com teclado; golpe de célula vizinha que encoste aciona, exterior sem alcance físico não; sem regra de célula central ou pés; sprite/hitbox 24×24 centralizados no sprite (inclusive 32×32); desenho único sobre espinhos ativos/recolhidos; veto de ocupação e persistência |
| Lava | Dano + lentidão sem bota; pode ser irregular | Não exigir bota em todo mapa; fase focada pode não oferecer; drenagem só após acionamento |
| Poções | Categoria consumível conforme catálogo | Fixture não comprova distribuição natural; não classificar como coração |
| Worker | Fila serial, publicação atômica, thread principal autoritativa | Equivalência de planos/certificados; descartar obsoletos; HTTP mesma origem; medir fade completo |
| Colisão | Inimigos não ocupam posição de Lyra | Hitbox/hurtbox nos dois modos; não resolver só visualmente |
| Ultimate | Preserva carga entre mapas da fase | Encerrar e esvaziar ao finalizar fase se habilidade baseada na barra ativa; sem contador redundante |
| Progressão | Defesa física, sem dash em Aventura | Não introduzir mudanças de balanceamento fora do escopo |
| Narrativa | IA sem autoridade mecânica; sem persistência permanente de textos | Não ressuscitar manifesto/cache descartado |

## Antes de 14F.4
Separar distribuição natural de política de obstáculos e de fixtures. Não alterar pesos sem aprovação. Conferir coexistência de obstáculos, revisitas, aquisição nativa, cobertura de seeds e equivalência sync/Worker. Balanceamento proporcional de tesouros/mímico continua adiado. Ver 03, 05 e 06 para comandos e cenários.
