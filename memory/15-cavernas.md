# Cavernas — identidades geométricas (15M.1A), estruturas ambientais (15M.1B), reservas espaciais (15M.1B.1) identidades regionais (15M.1C) e planejador (15M.1D), 31/12/2026

Laboratório independente; 15M.1A a 15M.1B.1 estão no commit `b79b51c`, feito pelo usuário. **Nada entra no sorteio do Aventura nem é carregado pelo `index.html` ou pelo Worker.** Status: 15M.1A **aprovada pelo usuário como base geométrica**; 15M.1B **aprovada pelo usuário como base para a continuidade** (estruturas ambientais, categorias de travessia e submersão); 15M.1B.1 **aprovada pelo usuário como base**; 15M.1C **aprovada pelo usuário** (31/12); 15M.1D **aprovada pelo usuário como prova de compatibilidade** (31/12); 15M.1D.1 **aprovada pelo usuário** (31/12), com a configuração Recomendada como referência. 15M.1D.1A entregue em 31/12, **aguardando avaliação**.

## Separação de conceitos (DD, usuário)
Cinco escolhas diferentes: tema da fase, identidade geométrica, ambiente predominante, ambientes secundários, composição visual. A 15M.1A implementa só a identidade geométrica. Ambientes futuros (Rochosa, Inundada, Mina abandonada, Cristalina, Profunda) nunca ficam presos a uma identidade.

## Quatro identidades (DD: descrição e pesos experimentais; chances, não cotas)
| Id | Nome | Peso | Forma |
|---|---|---|---|
| `galerias` | Galerias subterrâneas | 35 | câmaras irregulares e galerias sinuosas de largura variável |
| `formacoes` | Grandes formações | 25 | salas fundidas, pilares naturais, estreitamentos |
| `ramificadas` | Cavernas ramificadas | 25 | troncos maiores, ramos desiguais, câmaras no fim |
| `abismo` | Grande abismo | 15 | circulação em volta de um corpo intransponível, ilhas, travessias |

Parâmetros recomendados (CA, a validar): só em `AdventureNaturalIdentities.catalog`.

## Terreno (DD, §22)
Piso seco; água rasa (anda); água profunda e abismo (não anda); travessia (piso próprio: o que há embaixo não alcança quem anda). `AdventureNaturalTerrain` diz a célula nativa: 0, 6 (rocha) ou 15 (vão aberto: barra os pés, a magia passa; era 14 até a 15M.1D.2B).

## Construção
1. `NaturalStructure`: salas e ligações da partição nativa (`GeometryMultiregion.compose`), com portais de `PortalPlacement`; vazio e ilhas.
2. `NaturalCarving`: esqueleto de blocos 2×2 sempre aberto, que garante cada ligação por construção; por cima, campos de distância (elipses e curvas de raio variável) com ruído. A área mais funda fica com a célula. Entre áreas sem ligação fica rocha.
3. `NaturalFinish`: autômato celular, abertura morfológica 2×2, diagonais, pilares, sobras. `NaturalCrossings`: faixas de 2 células.
4. `NaturalRegions`: posse, fusões, regiões, grafo, medidas, candidatas (com os analisadores nativos de canto e passagem). `NaturalCertificate`: confere tudo de novo, não conserta.
- Escolha: sem o esqueleto, o recuo de rocha rompia galerias e recusava quase toda ramificada. Sem MCTS.
- `NaturalGeometry.generate`: até 8 tentativas; recusa tem motivo; **nunca troca de identidade**.

## Contratos
- Fusão não apaga sala: cada célula tem uma sala. Contato que o plano não previa entra no grafo com `origin:'geometria'`.
- Toda célula caminhável é alcançada por um corpo de 2×2 (Lyra: 12 px). Maior vão 8×8, como hoje. Ligações planejadas têm 2 células ou mais; contatos ocasionais podem ter 1.
- Travessia `required`: sem ela alguma parte fica fora de alcance (ilha com uma só ligação).
- Submersão (`utils/AdventureSubmersion.js`): só desenho, propriedade do terreno (profundidade, opacidade, cor, ondulações, respingos); decidida pelos pés; quem voa não molha. Não altera posição, velocidade, colisão nem ordem.

## Laboratório
`cavernas-geometria-lab.html` (vistas A–H e comparação) e `cavernas-circulacao-lab.html` (jogo real, Lyra sozinha; `?agua=` seis cenas). Ambiente por endereço: `ambiente=auto`, `abismos=`, `aguas=`, `travessia=`, `ilhas=auto|sim|nao`, `extensao=0.6–1.5`; vistas novas `antes`, `camadas`, `colisao`, `funcoes`, `rotas`, `ambientes`; na circulação, `camera=inteiro` e `inicio=x,y`. Código em `labs/cavernas/`. Teste: `tests/adventure/natural-geometry.test.js [identidade]`.

## Resultados (CA)
480 mapas com verificação completa, inclusive caminhada com a colisão real, e mais 4.800 só de geração: nenhum ficou sem mapa; os 480 são idênticos no Node, Edge e LibreWolf, também em Worker; no máximo 3 tentativas; 84 dos 4.800 recusados na primeira (45 no abismo), quase sempre por ligação estreita. Média de 8 a 12 ms.

## Decisões aprovadas sobre a 15M.1A (DD, usuário, 31/12)
- Grande Abismo **só em mapas grandes** (mais de 500 células). Pesos 35/25/25/15; nos compactos ele sai e os outros três se normalizam. O laboratório força qualquer combinação.
- Compactos podem ter fissuras, lagos, ilhas e travessias pequenas; não precisam distinguir bem as identidades.
- Menos lugares de passagem é aceitável: não deformar a geometria por isso; continuar medindo.
- Vão máximo continua 8×8. Submersão aprovada: preservar, sem perda de velocidade.

## Camada ambiental (15M.1B)
Fica sobre a base certificada, que só é lida. Separa tema, identidade geométrica, **estruturas ambientais**, identidade ambiental regional (não implementada), conteúdo e gráficos. Sem a camada, a saída da 15M.1A é a mesma.
- `NaturalEnvironments`: catálogo e tendências por identidade (chances, não regras). `NaturalBodies`: formas. `NaturalPassages`: travessias e medida da função. `NaturalEnvironment.generate(base,{abyss,water,crossing,islands,extent})`. `NaturalEnvironmentCertificate`: confere tudo de novo, não conserta.
- Abismos: interno, divisor, penínsulas, ilhas, fissura. Águas: lago, grande lago, curso, faixa rasa, região rasa, parcialmente inundada. Travessias: madeira (2–7 células), suspensa (4–12), pedra (2–7), arruinada (3 ou mais).
- **Função medida no piso, não declarada**: obrigatória, acesso opcional, ligação entre ramificações, atalho, rota alternativa; também em conjuntos (mesmo vão, mesma ilha). Pontes que sozinhas são atalhos podem ser obrigatórias juntas.
- Ruína nunca liga nada, a colisão segura, e só existe com outro caminho. Sem bandeiras, fitas ou marcadores (DD). Ilha sem ligação é só cenário. Ilhas dentro de lago ou abismo ficam secas.
- Pedido pelo nome nunca é trocado: recusa com motivo. Estrutura **sorteada** que falha 3 vezes é abandonada, com registro. Até 8 tentativas (16 com algo automático), sempre sobre a mesma base.
- Sem dano de queda, afogamento, lentidão, nado ou pulo (DD).

### Limites aprovados (DD, usuário, 31/12)
Cada estrutura tira até 30% do piso e todas juntas até 40%; o menor lado de um divisor tem 15% do piso ou mais; atalho economiza 8 passos ou mais e pelo menos metade do caminho entre as pontas; compacto sorteado recebe no máximo uma estrutura; três tentativas antes de trocar uma estrutura sorteada; Grande Abismo sorteado só em mapas grandes; vão de até 8×8; submersão atual. Não reduzir globalmente a frequência das estruturas. É aceitável que algumas sejam raras em Ramificadas e que ilhas secas cercadas por raso sejam raras (podem ser favorecidas na futura identidade regional Inundada).

### Outras decisões técnicas (CA)
Ilha a partir de 4 células; pedaço de piso a partir de 14; 3×3 da entrada sempre seco, corpos a 3,6 células dela; ruína tentada em 18% dos mapas automáticos, só onde há lugar válido; água nunca encosta em abismo; salas pequenas podem ser absorvidas por um corpo (aprovado com ressalvas; ver 15M.1B.1).

### Resultados (CA)
1.200 seeds por identidade sem nenhum mapa perdido; 31 a 81 recusas na primeira tentativa. 480 mapas iguais em Node, Edge, LibreWolf e Worker. Teste: `tests/adventure/natural-environment.test.js [identidade]`. Material: `BlueMoon-comparacoes\15M.1B`.

### Limitações (P)
- *(tratado pelas reservas da 15M.1B.1)* **Compactos sem lugar para canto nem passagem**: de 20, 25 e 19 em 60 para 34, 38 e 37 (Galerias, Formações, Ramificadas). Formações grandes sem passagem: 16 para 27.
- Uma ponte pode contornar uma passagem da base (11 dos 300 mapas grandes medidos): qualquer integração deve usar as candidatas **depois** do ambiente.
- Ilha seca cercada por água rasa é rara (6 em 240 mapas com raso pedido).
- Em Ramificadas, abismo interno, penínsulas, ilhas e ruína raramente cabem.
- Desenho provisório; cascatas e nascentes só previstas. Tempos: ver 15M.1B.1.

## Reservas espaciais (15M.1B.1)
Só no laboratório. Uma reserva é **necessidade de capacidade**, não posição: o ambiente pode usar qualquer lugar, desde que sobre um que sirva. A necessidade é simulada; nada vem ainda do planejamento da fase.
- `AdventureNaturalReservation`: `modes` canto, passagem, flexível (um dos dois) e simultânea (um canto e uma passagem que não se atrapalham). Necessidade é dado (`kind, dimensions, tiers, limits, wet, accept, partition…`); uma família futura entrega a dela pela mesma porta. Usa os analisadores nativos; `verify` confere a prova de novo.
- `NaturalEnvironment.generate(base, opções, {reserve})`. Sem `reserve`, o mapa é o mesmo e nada é registrado. Se o ambiente sorteado já atende, é ele que sai.
- Recuperação, nesta ordem: outra posição, menor extensão, outro arranjo da mesma estrutura, outra estrutura, nenhuma. Pedido pelo nome nunca é trocado nem retirado: `conflito`. Sem lugar na base e sem lugar criado: `incompatibilidade-original`, que não é falha do ambiente.
- Não aumenta o mapa, não cria sala, não muda portais, sem MCTS.
- **Passagem com desvio**: a validade é medida no piso final, com o lugar bloqueado. 11 mapas da 15M.1B estão em `tests/adventure/natural-bypass.fixtures.json`.
- Ilhas de 9 células ou mais têm contorno próprio. Travessia que repete outra (mesmas margens, pontas a 10 passos ou menos) perde pontos na escolha; não é proibida.
- **Salas absorvidas** por um corpo: `environment.changes.absorbed` diz tipo, para onde foi e ligações; ids não mudam; entrada e saída nunca são absorvidas.

### Decisões para a integração (DD, usuário, 31/12; ainda não implementadas)
- Mapa que não receberá puzzle: sem reserva. Puzzle necessário com modalidade indefinida: reserva flexível. Canto ou passagem só quando o planejamento exigir. Simultânea só no laboratório.
- Água rasa: labirinto, espelhos, mímico e barreiras poderão usar, com validação mecânica e gráfica; disparadores dependem de confirmação; sokoban, espinhos, abismo, lava e alavanca ficam em terreno seco.
- **Para a 15M.1D:** preservar os tipos de terreno durante o planejamento real; conferir as reservas de novo depois de `Architecture.reserve`; verificar família por família a compatibilidade com os terrenos.

### Incompatibilidades com o planejador do Aventura (a resolver na integração; nada foi mudado)
- A matriz do descritor só conhece 0 e 6: água e abismo se perdem. Raso vira piso comum; profundo e abismo viram rocha.
- `Architecture.reserve` pode mudar a matriz antes dos puzzles: a reserva precisa ser conferida de novo depois.
- Salas absorvidas somem de `rooms`; quem guardar id de sala da base deve consultar `absorbed`.
- O planejador põe no máximo um puzzle por mapa; a simultânea é simulação.

### Água rasa e puzzles (diagnóstico; nenhuma regra mudada)
Os analisadores nativos já aceitam raso (só veem 0/6): a exigência de piso seco é da camada das Cavernas. Tabela por família e recomendação no material.

### Resultados (CA)
- 480 seeds da 15M.1B, sete configurações: nenhum mapa que tinha o lugar na geometria original ficou sem ele com a reserva (nenhum `conflito` no sorteio). Compactos com canto ou passagem: 105 de 180 na geometria original, 66 com ambiente sem reserva, 114 com reserva flexível, 66 impossíveis.
- Regra mais rígida que a da 15M.1B (paredes do puzzle fora do 3×3 das entradas): por isso 75 e 114 compactos sem lugar, e não 64 e 109.
- Variedade: nos mesmos mapas, as frequências das estruturas mudam no máximo 3 em cada tipo. Pares de travessias repetidas 7 → 1; ilhas de 8 células ou mais em retângulo perfeito 47 → 6.
- Ambiente sem reserva: mediana 10 ms, P95 62, pior 253 (15M.1B na mesma medição: 12, 84, 335). Os 0,5 s eram mapas 26×26 pesados (110 a 180 ms) somados à medição em paralelo; o mais pesado ainda variou de 0,14 a 0,46 s. Com reserva simultânea, P95 0,5 s e pior 2,8 s.
- `AdventureRectangularRegion.analyze` (arquivo do jogo, **não alterado**): a mesma análise fica até 7 vezes mais lenta depois de umas 90 chamadas no mesmo processo (Node 26). Um laço por índice em `bfs`, com a mesma ordem, segura em 2 vezes. Avaliação autorizada na 15M.1C: ver o fim deste arquivo.

### Limitações (P)
- Simultânea: cada passagem é tentada só com as portas mais baratas (`shortcut:` no código); é a reserva mais lenta (até 3 s em mapa grande); passagem e flexível passam de 1 s em casos raros.
- A necessidade é simulada e o puzzle não é montado; o diagnóstico do raso mede espaço, não construção.

## Identidades ambientais regionais (15M.1C)
Só no laboratório. Diz qual ambiente cada parte do mapa tem; o mapa final é só lido.
- `AdventureCavernAmbiences`: **dados** do tema (identidades, pesos, afinidades, quantidades, proporções, cores, transições, preferências). `AdventureAmbientRegions`: motor genérico, recebe um perfil; outro tema traz o seu. `AdventureAmbientRegionsCertificate`: confere tudo de novo, não conserta. Desenho provisório: `labs/cavernas/regions.js`. Teste: `tests/adventure/ambient-regions.test.js [geometria]`.
- **DD (usuário):** cinco identidades (Rochosa 30, Cristalina 20, Inundada 20, Mina abandonada 15, Profunda 15); Fúngica reservada para Ruínas; compactos 75/25/0 e grandes 25/55/20 para 1, 2 e 3 identidades; afinidades por geometria e entre pares (só Inundada + Mina é média); Inundada exige água significativa; Profunda sem escuridão mecânica; nada de decoração, trilhos ou tilesets nesta etapa; sem MCTS.

### Como funciona (CA)
1. **Intenção**, antes das estruturas: um sorteio por peso × geometria. Se for uma identidade com `lean` (só a Inundada), `NaturalEnvironment.generate(base, opções, {lean})` multiplica as chances das águas. É chance, nunca pedido; uma só geração, sem ciclo. Sem `lean`, o ambiente é idêntico ao da 15M.1B.1 (1.920 mapas comparados com `b79b51c`).
2. **Predominante**, no terreno final: peso × geometria (alta 1,3, média 1) × estruturas reais (0,7 a 1,4) × 8 se for a pretendida; quem não é elegível fica com zero e motivo.
3. **Secundárias**: crescem de um núcleo por custo de caminhada (terreno afim barato; estreitamento e ponte caros) e param no tamanho em que a fronteira é mais curta. Cada identidade fica em um só pedaço, e a predominante também. Sem lugar, tenta outra; depois reduz a quantidade, com registro. Pedido por nome é recusado, nunca trocado.
4. Água profunda, abismo e rocha vão para a margem mais próxima: margens opostas podem diferir.
- **Área útil = piso caminhável** (seco, raso e pontes); território soma água profunda e abismo e é medido à parte. A predominante é sempre a maior no piso.
- Mínimo de região: 30 células, 6 delas com piso livre em volta. Faixas aceitas: segunda 22–47% com duas e 18–37% com três; terceira 13–28%.
- Inundada: 14 células de água, 12% do território e piso perto dela em 25% (predominante) ou 45% (secundária).
- Saída: `at` (uma região por célula, única grade), `regions`, `borders`, `across` (avistam-se só sobre água ou abismo), `crossings`, `route`, `draws`, `refusals`. `influence(mapa, regiões)` calcula a presença da vizinha, não a grava. Mina traz `axis` (eixo e pontos para escoras); Cristalina traz `color`.
- Fronteiras: aberta (4 células de influência de cada lado), margem 3, galeria 3, estreitamento 2, ponte 1.
- Cores: azul 35, violeta 25, verde 20, vermelha 20; segunda cor em metade das regiões, 10 a 25%. Azul tem arte própria; `lava B` tem vermelho, amarelo e rosa; verde só por recoloração (corrigido na 15M.2A). Cor e transição usam fluxos próprios e não mudam regiões.
- Travessias: guardam as identidades das margens e o aspecto sugerido (construção humana segue até a outra margem). Tipo e função nunca mudam.
- Endereço: `identidades=auto`, `predominante=`, `secundaria=`, `terciaria=`, `quantas=`, `cor=`, `transicao=0–2`, `intencao=`. Fixar `intencao` permite trocar identidades sem mudar o terreno.

### Aprovado com a 15M.1C (DD, usuário, 31/12)
Cinco identidades ambientais, quatro geométricas, distribuição da quantidade, regiões contíguas, mínimo de 30 células caminháveis, requisitos da Inundada, transição Cristalina → Profunda, cores 35/25/20/20 e o laço de `AdventureRectangularRegion.js`. Cristais de outras cores virão de recoloração convencional de recursos existentes. Cogumelos, raízes, vegetação subterrânea e formações orgânicas ficam para as Ruínas.

### Decisões técnicas por falta de especificação (CA)
Fatores numéricos, mínimos, cores e seus pesos, alcance das influências, transição Cristalina → Profunda, limite do que é "água significativa", quantidade forçada valer também para três em compactos.

### Resultados (CA)
Geração automática, 480 seeds com geometria sorteada: Rochosa 40%, Cristalina 19, Inundada 15 (10 sem intenção), Mina 16, Profunda 11; mapas sem água 208 → 170, lugares de passagem 201 → 196 sem reserva. Amostra equilibrada, 120 seeds por geometria: 36, 19, 15, 15 e 15; uma redução de quantidade. Nenhuma região em pedaços; com reserva, nenhum lugar original perdido. Mediana de 2,3 ms por mapa. 480 endereços iguais no Node, Edge, LibreWolf e Worker. Material em `BlueMoon-comparacoes\15M.1C`.

### Limitações (P)
- Inundada secundária é rara (18 de 265): precisa ter a água dentro da região.
- Rochosa sai acima do peso (40% contra 30%) por ter afinidade alta em três geometrias; Profunda abaixo (11% contra 15%) porque o Grande Abismo só sai em mapas grandes (6% da amostra).
- Sem a camada ambiental, `crossings` fica vazio mesmo com as pontes próprias do Grande Abismo; o desenho as mostra.
- 15M.1D: as regiões também vencem se `Architecture.reserve` mudar a matriz. Ordem: intenção, ambiente com reserva, alterações do planejador, nova conferência da reserva e só então `assign`.
- Em 15 dos 265 mapas com mais de uma identidade o caminho principal volta a uma já visitada; em 99 ele fica em uma só.
- A intenção aumenta a água e tira um pouco dos lugares de passagem sem reserva.

## Compatibilidade com o planejador (15M.1D, só laboratório)
- **Frequência (pedido do usuário, valores CA):** Rochosa ×1,15 e Profunda ×1,25 em galerias, formações e ramificadas; Inundada ×1,6 como segunda ou terceira. 480 seeds: Rochosa 40 → 36%, Profunda 11 → 15%, Inundada secundária 22 → 30; água, abismos e lugares de puzzle iguais.
- **Representação:** o planejador continua lendo 0/6 (seco, raso e travessia = 0; fundo, abismo e rocha = 6). O terreno viaja no descritor (`cavern`), e a elegibilidade é um filtro sobre os lugares que o jogo encontra. Na partida, fundo e abismo são tipo 15 (ver 15M.1D.2B em 04).
- **Ordem:** grafo → intenção → geometria → ambiente com reserva flexível → conteúdo nativo → recompor e certificar → identidades. Sem ciclo.
- **A:** todo conteúdo em piso seco. **B (experimental, não aprovado):** labirinto, espelhos, mímico, barreiras e disparadores, inimigos e recompensas podem usar raso; puzzle na água não entrega chave, botas nem alavanca. Ganho de B: 0 a 4 pontos por família; Mímico de passagem nunca montou com água.
- **Regras do experimento a validar (P):** cabeceiras de ponte protegidas; inimigos e recompensas no raso só em B; `Architecture.reserve` e `VolumePlan` desligados.
- **Resultados (CA):** 120 fases: puzzles 288 (Fortaleza 289), extra 53 (73), passagens 20 (41), alavancas 20 (31), arenas 26 (50), recompensas iguais. Compactos quase não recebem labirinto, barreiras, abismo nem passagens: a causa principal é a geometria, não o ambiente. Reserva própria de passagem ou de canto rende pouco mais que a flexível, e nada nos compactos. O planejador já põe 80% das recompensas soltas em regiões opcionais; a preferência experimental leva a 85%.
- **Aprovado (DD, usuário, 31/12):** cenário A como principal, com água rasa livre para Lyra, inimigos, recompensas livres e baús comuns; seco para puzzles, chaves, botas, alavancas, portas, arenas e o que for obrigatório; pontes, cabeceiras e entradas protegidas; pesos novos; reserva flexível como padrão; identidades depois da montagem; sem preferência por regiões opcionais; B só no laboratório; `Architecture.reserve` e decoração sólida desligadas.
- **Limitações (P):** puzzles não resolvidos à mão no navegador; navegação de inimigos em combate não verificada; 792 inimigos encostados em parede contra 306 na Fortaleza. Mudanças que a integração pediria no jogo estão no LEIA-ME da etapa.

## Laço de `AdventureRectangularRegion.js` (exceção autorizada na 15M.1C)
**Mantido.** `for…of` trocado por laço de índice em `bfs`, mesma ordem. 394 entradas e 116.765 candidatos iguais; 16 fases completas iguais em Node, Edge e LibreWolf, página e Worker. Cerca de 30% menos por análise, 7 a 18% no planejamento (0,03 a 0,07 s por fase). Teste: `tests/adventure/rectangular-region.test.js`.

## Limitações da 15M.1A
- *(resolvido: não é mais sorteado em compactos)* **Compactos quase não comportam puzzles no Grande abismo** (58 de 60 sem canto nem passagem; orgânica de hoje: 11).
- **Puzzle de passagem falta também em mapas grandes**: 31 de 60 no Abismo, 18 em Formações, 5 em Galerias, 1 em Ramificadas (orgânica: 2). Canto cabe em quase todos.
- O vão máximo de 8×8, herdado da geração atual, obriga pilares em Formações.
- Mapas compactos têm só 4 a 6 salas: as identidades ficam menos distintas.
- Não verificado: `AdventureArchitecture.expand`, sorteio de conteúdo e Worker do planejamento com esta geometria.
- LibreWolf protege a leitura do canvas: o PNG exportado sai adulterado sem permissão; a página avisa.

## Refino e distribuição de conteúdo (15M.1D.1, só laboratório, aprovada em 31/12)
- Causa da falta de lugar nos compactos: limite do jogo de 5% de células por puzzle (10 ou 11), não a área. Lugares próximos pedem 14 a 20.
- Refino recomendado: pela função do mapa lida do grafo, antes do ambiente e sem conhecer o puzzle; passagem se o mapa principal aceita, senão canto de 36 células; só em mapas de até 500 células. Reserva pela função: passagem ampla em principais grandes, com volta registrada à flexível.
- 240 fases, A para recomendada (Fortaleza): passagens 42 para 65 (83), extras 115 para 133 (142), arenas 49 para 57 (97), inimigos junto da parede 25,2 para 11,3% (10,0%).
- Custo: refinados com mais ciclos e menos pontas e gargantas; frequências de ambiente e identidade estáveis. Passagens em compactos: ganho por família pequeno, mas 9 para 21 em 240 fases.
- Os seis inimigos comuns têm colisão 12×12 e nenhum voa; morcego e diabinho são os mais encostados.
- Arenas: cabem em 57% dos mapas livres da Fortaleza e 34% nas Cavernas; o veto dos inimigos pesa igual nos dois. Labirinto nível 2 tem lugar, mas a montagem é recusada (3 de 48).
- Propostas, não decididas: limite de alterações próprio das Cavernas. Arena em câmara natural e arena antes dos inimigos: medidas na 15M.1D.1A.

## Arenas em câmaras naturais (15M.1D.1A, só laboratório, aprovada em 31/12)
- Decisão do usuário: água rasa pode ficar dentro da arena, conservada, sem piso de batalha por cima e sem efeito mecânico.
- 240 fases (Fortaleza 97 arenas, retângulo 57): natural com a ordem atual 12; recolocando fora da câmara os inimigos daquele mapa 46 (20 compactas, retângulo 10); retângulo e natural juntos, recolocando, 73 (65 retangulares). Natural não muda célula; retângulo muda 30 na mediana.
- Das 59 regiões abertas da 15M.1D.1: nenhuma na ordem atual, 10 recolocando. Demais: único caminho 14, pequenas 10, barreiras demais 9, corredor 8, boca larga 5.
- Limites medidos: 36 células úteis, até 110, até 4 acessos de no máximo 4 células, até 8 barreiras.
- Impacto: só o puzzle extra muda (133 para 131 em 240 fases).
- Decisões do usuário (31/12): arenas só em câmaras naturais, sem retângulo como reserva; recolocar os inimigos externos do mapa da arena; arenas opcionais; paredes originais intactas; piso de batalha só no seco; acessos de até 4 células, preferindo 2 ou 3 entre candidatas equivalentes. Sem decisão: câmara no único caminho (43 para 71 mapas livres) e perseguição que contorne quinas.

## Validação funcional (15M.1D.2, só laboratório, 31/12, sem avaliação manual)
- Implementado: inimigos reposicionados só em piso alcançável a partir dos portais sem a câmara. Nas 240 fases mudaram só os inimigos dos mapas de arena das seeds 30, 59, 63, 102, 109, 216, 258 e 320.
- Fundo e abismo eram tipo 14, que barra pés e projéteis. Resolvido na 15M.1D.2B: tipo 15, a magia passa (ver 04).
- Perseguição: mapa aberto igual à Fortaleza (parado em parede 0,36% e 0,49%). Em arena natural 0,65% contra 0 no retângulo, porque `AdventureEnemyNavigation` desliga com arena ativa. Ligada só no teste, limitada às células da arena, resolve todos menos o escudeiro. Feita no jogo na 15M.1D.2A (ver 04).
- Labirinto nível 2 (3 de 48 nos compactos): salas pequenas não comportam a regra do nível. Não é defeito; não relaxar.
- Economia, Cavernas e Fortaleza: equipamentos 235 e 255, fases sem equipamento 29 e 11, poções 58 e 80; inimigos, XP, elites e habilidades equivalentes. Resolvido na 15M.1D.3: mínimo de um equipamento por fase, sem mínimo de poções (ver 03).
- Chegada: inimigo a menos de 5 passos em 380 portais, contra 188; mínimo 4 nos dois.
- Para a 15M.2: entrada alagada da arena precisa de aviso visual; no seco o piso de pedra já avisa.

## Decisões do usuário para etapas futuras (01/01/2027, ainda não implementadas)
- *(feito na 15M.1D.2B)* Projéteis mágicos atravessam água profunda e abismos.
- Arenas das Cavernas preservam o piso original de batalha e a água rasa.
- As barreiras poderão ter identidade gráfica própria das Cavernas.
- Pequenas bases de pedra indicarão os limites da arena antes da ativação, também em regiões alagadas.
- Primeiro mapa após a antessala, conferido nos 240 planos: só combate (sem puzzle nem arena) e ninguém nasce a menos de 8 células da chegada (mínimo 8,0). A regra é só desse mapa; nos demais, a chegada segue como está. O usuário confirmou que os problemas de chegada das seeds 42 e 210 ocorreram só em testes isolados (`mapa=`), não em partidas completas; sem auditoria separada.

### Consolidadas na 15M.1D.3 (DD, usuário, 01/01/2027; não reabrir sem evidência nova)
- Arena natural é opcional e preserva a geometria e o piso original de batalha.
- As barreiras podem ter identidade gráfica própria e devem mostrar as bases de pedra antes da ativação, também sobre água rasa.

### Para a etapa audiovisual (feito no laboratório na 15M.2A e na 15M.2B; no jogo, não)
- Conferir e reutilizar os efeitos de respingo que já existem no laboratório (`utils/AdventureSubmersion.js`).
- Submersão visual parcial de personagens terrestres quando couber. Criaturas que voam ou flutuam (morcegos, por exemplo) sem submersão nem respingo, sem mudar colisão.
- A biblioteca do usuário tem agora a pasta `bgs` (Drips, River, Wind, Darkness e outros). Avaliar sons ambientes por contexto, com transição gradual de volume.

## Direção artística (15M.2A e 15M.2B, 01/01/2027; só no laboratório)
- DD (usuário): proposta B, "Rocha-mãe escura": geometria arredondada e rocha escura, com material e tom das paredes variando por identidade; as cinco identidades ficam. Cristais recoloridos. Densidade 1. Trilhos na Mina. Vegetação, raízes e cogumelos só nas Ruínas. Piso original de batalha; bases de pedra visíveis antes da ativação. Abismo natural e de puzzle podem ter o mesmo fundo preto. Morcegos e diabinhos flutuam sobre a água (só gráfico). `cave.ogg` é o tema; som ambiente contextual. Projeto particular, sem comércio nem distribuição; manter o registro de origens.
- Leitura: raso = piso visível sob a água; profundo = escuro com queda submersa; abismo = borda, parede que desce e preto. Peças grandes só contra a parede; no piso, só detalhes rentes.
- CA, causa das quinas ruins: `Dark_Round_Cliffs001` é um penhasco pronto de 3×5 células, não um autotile. Montar o anel só com as quatro curvas dá escamas, abas e cortes. Não repetir: o contorno é calculado sobre o mapa e a folha só fornece textura. Ele fica a menos de meia célula da colisão (pior caso 15,6 px; conferir com `15M.2B\scripts\contorno.js`).
- EXP (15M.2B): `arte=b2` é a B aprimorada; `arte=b` é a original, idêntica à entregue na 15M.2A. Luz pré-calculada; só cristais e lanternas oscilam. Cada região cristalina tem ao menos um aglomerado aceso. Limite: parede mudada por puzzle custa um quadro de 0,1 a 0,2 s; resolver na integração.
- EXP, som: Gotas 1 de base e no máximo uma voz por cima: água 0,55, vento 0,13, profundezas 0,20 (calculados, não ouvidos). Cheio a 2 células, zero a 8; 4 s entre trocas; arena 40%; silêncio em pausa, derrota, diálogo e chefe.
- No jogo, na integração: falta `cave.ogg` em `tracks` de `AdventureMusic.js` e o tema no catálogo.
- P: avaliação manual da b2, volumes de ouvido, e produzir ou não face rochosa contínua, trilhos em curva e T e cordas de ponte (medidas no LEIA-ME da 15M.2B).

## 15M.3 — Cavernas e F2 no jogo (01/01/2027, sem commit; avaliada e direção artística aprovada pelo usuário)
- DD (usuário): a B2 é a base artística; não trocar por arte nova o que ela já aprovou. Nas antessalas, corredores e salas de chefe o tema é o da fase.
- **Planejamento:** `model/AdventureCavernPlanning.js` (adaptador do laboratório, sem nomes dele), `AdventureNatural{Refine,Chambers,Arena}.js`, `AdventureCavernResult.js`. O laboratório continua com as cópias dele, para consulta.
- **Imagem:** `utils/AdventureCavern{Atlas,Relief,Props,Painter,Workshop,ArtWorker,Scenery,Rooms,Art,Ambience,Runtime}.js`. Um Worker próprio pinta cada mapa inteiro; `Scenery.next` prevê a mudança de parede de um puzzle e o pedaço fica pronto antes. Colado, é idêntico ao mapa pintado por inteiro (CA). Ficam retidos o mapa atual e os vizinhos; tudo é solto ao sair da fase, da partida ou na derrota.
- **Pisos de puzzle:** Sokoban, espinhos e faixas de labirinto/disparadores são pintados no próprio chão (`boards`), com a sombra e a luz da caverna; a rocha entra até ~4 px. Buraco da alavanca e fosso do abismo têm borda rochosa. Só imagem; células iguais.
- Corrigido na 15M.3.1: ao resolver o Sokoban, `Grid.desenhar` pintava a textura da Fortaleza por cima da dissolução. `AdventureSokobanFloor.drawBase` não age quando `AdventureCavernRuntime.holds(scene)`. Conferidos no Edge headless, sem textura da Fortaleza: alavanca, dreno de lava, porta com chave, arena, botões e conclusão das barreiras, remoção de paredes. Só o Sokoban dissolve paredes (`wallFades`), e nas Cavernas `begin` sempre cobre o chão.
- **Salas fixas:** `AdventureCavernRooms.js`: antessala (Mina, luz quente), corredor (Profunda), Talos (azul), Vesper (violeta), Balthor e Behemoth por baixo da arena que eles mesmos desenham.
- **Som:** ganhos da 15M.2B, calculados e não ouvidos. Silêncio nas salas de chefe; só gotas na antessala e no corredor. Arquivos `assets/cavern-*.ogg` (o Windows não distingue `Drips` de `drips`).
- CA: `cavern-art.test.js`, `second-phase.test.js`. Não ler o canvas de volta para nada: o LibreWolf devolve pixels falsos; a folha tem decodificador PNG próprio.
- Limite: ~160–220 ms ao chegar o plano da fase, com Lyra ainda diante do portão fechado da antessala.
