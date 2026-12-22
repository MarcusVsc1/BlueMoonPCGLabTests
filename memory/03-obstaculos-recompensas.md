# Obstáculos e recompensas

## Design
- DD: lava irregular pode restringir caminho sem impedir passagem ou bloquear rota opcional. Sem bota: dano e lentidão. Bota anti-lava como equipamento; oportunidade depois de ver lava, próxima no grafo quando aplicável; pode vir de puzzle. Fases focadas em lava podem não oferecer bota. VM: overlay de borda transparente sobre lava.png.
- DD: alavanca e todos os elementos associados no mesmo mapa; evitar backtracking obrigatório. Acionamento por espada, veto de ocupação, persistência na revisita.
- DD: chave/porta obrigatória ou opcional conforme plano; verificar dependências, alternativas e ausência de bypass. Não exigir habilidade aleatória incontornável.

## Contrato 14F.3D (CA local)
- Família define momento da entrega; tipo define adaptador. Espinhos/maze de canto: montagem imediata. Sokoban/espelhos/mímico: resolução nativa. Não criar evento artificial de conclusão por contato com centro.
- Chave adquirida pela coleta nativa, bota ao equipar, alavanca no primeiro acionamento válido. Disponibilidade não é aquisição; revisita não duplica. Recompensa substituta não deve deixar coração intermediário.
- Âncora certificada dentro da reserva, sem passagem bloqueada, fallback interior estável; mecanismos preservam âncora própria.
- Histórico: lote atômico, idempotência, consultas imutáveis e serializáveis, candidatos recusados apenas em diagnóstico. `bmAdventureRewards()` no console; sem tela própria.
- Sokoban: som, dissipação 1 s, partículas/brilho, prévia fade e entrega 1,5 s (CA, percepção pendente).
- Poções HP/Mana testadas apenas por fixture dirigida; sem emissor procedural natural ou URL de seleção de poção como recompensa. Corrigida classificação errada como coração em AdventureRewardRuntime.tagPuzzle.

## Seleção natural 14F.4B (CA local)
- A primeira fase padrão com antessala reutiliza a política de famílias de obstáculos, os puzzles já planejados e seus certificados. A associação mantém o orçamento nativo e substitui a única recompensa principal; labirinto de passagem e mapa de entrada não são fontes.
- Prioriza conjuntos com chave obrigatória e fontes de nível mais baixo; rejeita dependência de saída ligada a fonte acima de N2. Reconsidera combinações no limite de busca e usa a política anterior como alternativa quando não há associação aceita.
- Chave, alavanca local e lava podem coexistir quando os mapas das famílias permanecem separados e as provas conjunta e de dependências passam. As botas seguem a exposição prévia à lava na produção e registram aquisição ao equipar. Permanecem os modos dirigidos e os ciclos de entrega da 14F.3D.

## Ancoragem e apresentação 14F.4B.1 (CA local)
- Chaves, botas e mecanismos usam o contrato espacial comum: centro do piso dissolvido no Sokoban, centro óptico nos espelhos, ponto de entrega nativo no mímico e objetivo no labirinto de canto. Espinhos vinculam a alavanca ao centro certificado, sem fallback para piso seguro externo.
- Espada continua necessária. A única restrição de acionamento nos espinhos é o contato físico da lâmina nativa com os pixels visíveis da alavanca; não há exigência de célula central, zona de coleta ou pés sobre espinho. Disponibilidade continua distinta da primeira aquisição.
- Sokoban: prévia da recompensa efetiva e entrega aos 1,5 s. Espelhos: som e animação óptica antes da entrega aos 0,8 s. Mímico: fade nativo de 0,35 s para a recompensa funcional. Sem coração intermediário.

## Revisão 14F.4B.1R1
- A drenagem dos espinhos usa a camada normal dos objetos, acima da armadilha e uma única vez. No empate do eixo Y, mecanismos e chaves dos espinhos são desenhados à frente de Lyra.
- Histórico superado (22/12): a primeira versão R1 condicionava o acionamento a uma zona de células centrais e, havendo espinhos nela, aos pés sobre um espinho. Essas regras 1 e 2 nunca foram solicitadas e foram removidas por decisão explícita do usuário. Para espinhos, a alavanca é acionada por qualquer golpe cuja lâmina nativa encoste nos pixels visíveis, inclusive de célula vizinha; golpe fora do alcance físico é recusado. Golpe recusado não consome o intervalo do mecanismo; sucesso aplica 0,6 s.
- Centralização: `desenharAlavanca` desenha o quadro 24×24 em `(-12, -12)` relativo ao sprite e `CollisionSystem.leverRects` usa `(s.x-12, s.y-12)` com fallback em `(s.x, s.y)`, alinhando sprite e hitbox mesmo com sprites 32×32. Cache-busters `bmLeverCenter=1`. Ver `C:\sokoban\BlueMoon_Aventura_14F4B1R1_retificacao_relatorio.json`.

## Casos críticos
- 113 natural: alavanca do Sokoban `(25,9) → (26,18)`, chave dos espelhos `(22,16) → (9,16)`. 55 natural: drenagem `(14,8) → (9,10)`. Coordenadas em células; ambas as seeds mantiveram os vínculos.
- 2019 `reward-local-spikes`: Mapa 2 (índice 1), célula (10,13), 12 buracos iniciais, alavanca desde montagem. Âncora antiga (2,11) rejeitada. Travessia não aciona.
- 2019 `local`: Mapa 2 espinhos/coração; Mapa 3 (índice 2), célula (4,18), seis buracos iniciais. Alavanca convencional visível mesmo com y igual ao de Lyra.
- 2024 `reward-lever`: Mapa 6 (índice 5), célula **(12,15)** na 14F.4B.1, em vez de (19,15). Disponível desde montagem; exige espada com contato físico na alavanca, sem concluir o puzzle ao chegar. Chave do Sokoban índice 6.
- 2002: Sokoban/chave e mímico/bota; conferir âncora, revisita e entrega nativa. Índices do relatório devem ser distinguidos dos números exibidos.
