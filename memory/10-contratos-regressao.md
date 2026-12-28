# Matriz de contratos e regressões

Checklist derivado de 01–07; não substitui os detalhes desses documentos. Status conforme 00. Os testes abaixo são critérios recomendados, não novas certificações.

| Área | Invariante | Verificação / erro a evitar |
|---|---|---|
| Modos | Tradicional preservado | Testar fluxo afetado em ambos; não aplicar regras exclusivas de Aventura globalmente |
| Geração | Sem âncoras fixas artificiais; aproveitar regiões naturais | Diversidade, conectividade e dependências; não introduzir MCTS para avaliar espaço |
| Arquitetura | Espessura reservada antes do planejamento; máximo de 6 linhas por mapa; material pertence à fase, não à identidade | Nunca expandir depois do planejamento (corta lava); desenho cobre só células de parede |
| Decoração volumétrica | Última etapa do pacote, fora de áreas funcionais; só a base é sólida (1×1; trono e estante larga, 2×1); nada funcional começa escondido; transparência só por Lyra | Desligada ou com `Volumes=0`, plano funcional idêntico; nunca tratar a altura visual como parede; peça ao lado de Lyra visível fica a 100% |
| Escadarias de cenário | Só desenho: sem célula, colisão, velocidade, altura, texto ou destino próprios; nunca em área protegida | `Stairs=0` muda apenas degraus e extensão de tapetes; nunca reutilizar a lógica das escadas de portal |
| Grafos | Ciclos não podem permitir bypass obrigatório | Verificar caminhos alternativos e dependências, não apenas rota principal |
| Antessala | Segura e fora do grafo; planta única para todas as fases, sem seed; portão só abre com a fase publicada | Nunca liberar a passagem antes do fim da abertura; por fase mudam só recursos visuais. Primeiro mapa verdadeiro tem combate; não contabilizar antessala como nó |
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
| Resultados da fase | Contagem só onde o HP sai ou o XP é dado, uma vez; congela no portão da arena; diagnóstico não altera a ficha; sem recompensa ou cura | `tests/adventure/phase-results.test.js` |
| Causa da morte | Registrada só no golpe que zera o HP, na ordem nativa; a primeira vale; Partida nova começa sem causa; Tradicional segue em `BMRun` | `tests/adventure/death-cause.test.js` |
| Refúgio Astral (15K.1B) | Células de 16 px só nele; nenhuma ação ofensiva começa; um botão, uma função; travessia só dentro do arco; estado da Partida igual na entrada e na saída; sem tempo na fase; uma música por visita | `tests/adventure/refuge.test.js`; `boss`, `phase-results`, `phase-music` |
| Memória de Aion (15K.2) | Só Partidas com encontro; um encontro por interlúdio e um desfecho por Partida; consultar não consome; diagnóstico, laboratórios e Tradicional nunca tocam a chave real; falha de armazenamento não chega ao jogo; mesmo planejamento com qualquer histórico | `tests/adventure/aion-memory.test.js`; `death-cause`, `refuge` |
| Conversa com Aion (15K.3) | Falas aprovadas letra por letra; só o diálogo lido até o fim é contado; três por visita, sem reinício do contador; Lyra não herda nada de outra Partida; nenhum sorteio do jogo é consumido; sem Aion, sem encontro; pelo botão, só com Lyra voltada para ele (15K.6.1) | `tests/adventure/aion-dialogues.test.js` (F2); `aion-memory`, `refuge`, `boss` |
| Loja de Aion (15K.5) | Um estoque por Partida e fase, com sorteio próprio; compra inteira ou nenhuma; recusa não altera nada; o botão que abre não compra; memória e diálogos de Aion intactos; sem Aion, sem loja | `tests/adventure/aion-shop.test.js`; `aion-dialogues`, `equipment` |
| Aprimoramento (15K.6) | +0 do catálogo intocado; ganho em toda transição; só o próximo nível do item vestido; transação inteira ou nenhuma, revalidada; sem cura; estoque, conversas e memória de Aion intactos; sem Aion, sem serviço | `tests/adventure/aion-shop.test.js` (F a I); `equipment-catalog` |
| Chaves por fase (15K.5.1) | Ficam até o portão de saída da arena; ali saem todas, uma vez, e só elas; nenhuma chega aos Resultados, ao Refúgio ou à fase seguinte; Tradicional intacto | `tests/adventure/phase-results.test.js` (`chaves`) |
| Chefes (15J) | Salas fora do grafo e do plano; RNG próprio; marcação = dano; recompensa uma vez; música do chefe não sobrevive à derrota nem ao reinício | `tests/adventure/boss.test.js`; mudança de fase só do interlúdio para a antessala |
| Vesper (15L) | Sorteio próprio, sem mover o plano; ilusão nunca entra no elenco nem nas estatísticas; Farsa só com HP zero e uma vez; recompensa só após sobreviver; toda marcação tem fuga na velocidade-base; nenhuma condição por chefe no Fighter ou no Runtime | `tests/adventure/boss-vesper.test.js` |
