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

## Casos críticos
- 2019 `reward-local-spikes`: Mapa 2 (índice 1), célula (10,13), 12 buracos iniciais, alavanca desde montagem. Âncora antiga (2,11) rejeitada. Travessia não aciona.
- 2019 `local`: Mapa 2 espinhos/coração; Mapa 3 (índice 2), célula (4,18), seis buracos iniciais. Alavanca convencional visível mesmo com y igual ao de Lyra.
- 2024 `reward-lever`: Mapa 6 (índice 5), célula (19,15), drenagem disponível desde montagem; lava ativa até espada. Chave do Sokoban índice 6. Esta regra substitui roteiro antigo que exigia contato com objetivo.
- 2002: Sokoban/chave e mímico/bota; conferir âncora, revisita e entrega nativa. Índices do relatório devem ser distinguidos dos números exibidos.
