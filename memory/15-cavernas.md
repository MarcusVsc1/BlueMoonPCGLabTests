# Cavernas — identidades geométricas (15M.1A), estruturas ambientais (15M.1B) e reservas espaciais (15M.1B.1), 31/12/2026

Laboratório independente, sem commit. **Nada entra no sorteio do Aventura nem é carregado pelo `index.html` ou pelo Worker.** Status: 15M.1A **aprovada pelo usuário como base geométrica**; 15M.1B **aprovada pelo usuário como base para a continuidade** (estruturas ambientais, categorias de travessia e submersão); 15M.1B.1 CA, P: avaliação manual. Não iniciar a 15M.1C sem pedido.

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
Piso seco; água rasa (anda); água profunda e abismo (não anda); travessia (piso próprio: o que há embaixo não alcança quem anda). `AdventureNaturalTerrain` diz a célula nativa: 0, 6 (rocha) ou 14 (intransponível que não é parede).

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
- `AdventureRectangularRegion.analyze` (arquivo do jogo, **não alterado**): a mesma análise fica até 7 vezes mais lenta depois de umas 90 chamadas no mesmo processo (Node 26). Um laço por índice em `bfs`, com a mesma ordem, segura em 2 vezes. P: decidir antes da integração.

### Limitações (P)
- Simultânea: cada passagem é tentada só com as portas mais baratas (`shortcut:` no código); é a reserva mais lenta (até 3 s em mapa grande); passagem e flexível passam de 1 s em casos raros.
- A necessidade é simulada e o puzzle não é montado; o diagnóstico do raso mede espaço, não construção.

## Limitações da 15M.1A
- *(resolvido: não é mais sorteado em compactos)* **Compactos quase não comportam puzzles no Grande abismo** (58 de 60 sem canto nem passagem; orgânica de hoje: 11).
- **Puzzle de passagem falta também em mapas grandes**: 31 de 60 no Abismo, 18 em Formações, 5 em Galerias, 1 em Ramificadas (orgânica: 2). Canto cabe em quase todos.
- O vão máximo de 8×8, herdado da geração atual, obriga pilares em Formações.
- Mapas compactos têm só 4 a 6 salas: as identidades ficam menos distintas.
- Não verificado: `AdventureArchitecture.expand`, sorteio de conteúdo e Worker do planejamento com esta geometria.
- LibreWolf protege a leitura do canvas: o PNG exportado sai adulterado sem permissão; a página avisa.
