# Behemoth, o Colosso Errante

Quarto chefe convencional. **Integrado ao Modo Aventura na 15L.3C (31/12/2026); a seção 15L.3C prevalece.** 15L.3A (30/12/2026): laboratório do combate comum às seis variantes. Avaliado pelo usuário, que aprovou a estrutura geral. **15L.3A.1 (30/12/2026): correções e refinamento do laboratório;** base física avaliada manualmente. **15L.3B.1 e 15L.3B.2 (30/12/2026): mecânicas das seis variantes, só no laboratório; 15L.3B.3 (31/12/2026): refinamentos pedidos depois de jogar, aprovados;** Marcas: **DD** decisão do usuário; **EXP** valor ou solução provisória do laboratório; **P** pendente.

## Identidade — DD
- Um só chefe, id `behemoth`; nome **Behemoth**; título **provisório** "o Colosso Errante". Enorme, pesado, lento para virar; a força está na investida.
- O tema da fase escolhe a variante: Fortaleza Encouraçado, Cavernas Cristalino, Ruínas Ancestral, Santuário Sagrado, Vulcão Vulcânico, Neve Glacial. São o **mesmo chefe**: nunca duas numa campanha. Vulcão e Neve não existem no gerador.
- Folhas feitas pelo usuário (288 × 384, 3 × 4, 96 px), copiadas sem alteração.

## Aprovado pelo usuário na avaliação da 15L.3A — DD
- 128 px; composição Distribuída com 11 obstáculos; seis variantes; arena ampla que se abre com a luta; tudo o que está em "Mecânica comum" (investidas só cardinais, sem contorno de caminho nem desvio).
- **Lyra ao lado da faixa da investida, golpeando quando ele passa, é estratégia legítima:** sem invulnerabilidade, resistência ou punição contra ela.
- A Erupção destrói o obstáculo e fere o Behemoth no mesmo golpe.
- O **especial da variante, aos 50%, será obrigatório e executado uma vez por batalha** (feito nas seis variantes, 15L.3B.1 e 15L.3B.2). A fúria permanente a 30% fica **sem** segundo limite obrigatório de vida.
- Vida experimental principal 2000 (comparar com 1500, 1800 e 2250); com 1500 a luta física ficou curta e fácil. O piloto automático não serve de critério único. Balanceamento final só depois das mecânicas temáticas.

## Mecânica comum — DD (valores iniciais pedidos pelo usuário; ajuste fino P)
- **Caminhada** 40 a 55 px/s, quatro direções; obstáculos inteiros a bloqueiam. Obstáculo entre ele e Lyra não impede a investida.
- **Investida Colossal:** cardinal, 1 s de preparo, trajetória fixa, 280 px/s, dano 30, uma vez por investida. Quebra obstáculos sem parar, desviar, atordoar ou irritar; só termina na parede externa: 2 s atordoado e +1 irritação, qualquer que seja a distância. Lyra é afastada para o lado, nunca empurrada até a parede.
- **Pisão (reformulado na 15L.3A.1):** 1,2 s de preparo; 0,2 s de descida; no impacto começam juntos tremor de 0,4 s, atordoamento global de 1,2 s e recuperação de 1,5 s. A distância não há dano, mas a pose de dano dura todo o atordoamento; dano 25 só sob as patas dianteiras; encostar nele durante o atordoamento não fere. Não quebra obstáculos.
- **Salto:** 0,8 s; 1,8 s no ar, inatingível; alvo fixo 0,9 s antes; raio 72, dano 35; 1,5 s. Quebra obstáculos na queda; não irrita nem paralisa.
- **Irritação e fúria temporária:** na 3.ª parede convencional, rugido e **três investidas a mais** (360 px/s, 0,8 s de preparo), sem atordoar nem irritar; exaustão de 4 s; contador a zero. Só som e visual, nenhuma barra.
- **Etapas:** acima de 50%, tudo; a 50%, a carapaça racha para sempre e o convencional volta; a 30%, **fúria permanente** (três investidas e exaustão, em ciclo; sem pisão, salto ou convencional). Cada transição uma vez; nada devolve a carapaça.

## Obstáculos destrutíveis — DD
| | Bloqueia | Destrói |
| --- | --- | --- |
| Lyra e Behemoth andando | sim | não |
| Espada e lâmina flamejante | sim (não atravessam) | não |
| Magia, carregada, perfurante, Convergência | sim | não |
| Ruptura temporal, pisão | — | não |
| **Erupção**, na área efetiva | — | **sim, a única de Lyra** |
| Investida (também em fúria), queda do salto, entrada | não | sim |

Destruído, some a colisão na hora e ficam só lascas rentes ao chão, abaixo de todos, nunca transparentes; não volta até a batalha seguinte.

## Soluções provisórias do laboratório — EXP
- Tamanho 128 px (corpo no chão 76 × 44, o mesmo nas quatro direções); arena de 800 × 384 px; composição Distribuída com 11 obstáculos. Vida 2000, Defesa 25, contato 22, 48 px/s.
- A transição espera a ação em curso terminar; caminhando, começa na hora. Golpe que cruza os dois limites passa pela carapaça antes da fúria permanente. Curso criado sem variante (só em teste) não tem piso de vida: `skipped` e `limiar-saltado` marcam o salto de limite.
- Paralisia: comandos de Lyra param e voltam sozinhos, em tempo real. A magia em carga se perde; **com Vitalidade III (DD) ela espera, não dispara no atordoamento e continua conforme o botão** (solto: sai o disparo já carregado, no primeiro passo livre); a Convergência não dispara e seu tempo corre; a Ruptura não encurta a paralisia; Erupção já lançada continua.
- No ar só a **queimadura** o fere (DD); golpes, magia e Erupção não. Derrotado no ar, ele cai sem o impacto do salto. Na metade do voo, fora da tela, passa a ser desenhado sobre a sombra; o corpo sólido só chega no pouso.
- **Fim da luta (DD):** com o Behemoth ou Lyra derrotados nada mais é emitido (um só ponto em `AdventureBehemothView.step`); na derrota do Behemoth o que está no ar termina; na de Lyra a morte nativa congela a cena até o Game Over. Reinício e troca de cenário cancelam sons e o reinício automático pendente.
- `course.calm()`: falso do preparo ao fim da recuperação do pisão. Nenhum perigo de variante nasce enquanto é falso. Um pilar que a Erupção derruba não protege o Behemoth do mesmo golpe.
- Sem contorno de caminho: alinha por no máximo 1,8 s e investe na melhor direção.

## Decisões que faltam — P
Vida e Defesa finais; duração do atordoamento (0,8 a 1,5 s no painel); aparência nova (entulho, colunas, piso, rachaduras, exaustão); música. Sons: aprovados pelo jogador (15L.3B.3).

## 15L.3B.1 (30/12/2026) — Glacial, Vulcânico e Encouraçado, só no laboratório
Parte dos valores mudou na 15L.3B.2 (abaixo), que prevalece.

**Especial aos 50% — DD:** obrigatório, um por batalha, a ruptura é o preparo; nenhum dano o pula; aos 30% não há segunda trava (a fúria permanente se registra e respeita as restrições do especial); a derrota encerra tudo na hora. **EXP:** a vida para em 50% até o especial começar (no Vulcânico, até acabar), por `e._bmWard`, como em Balthor; a ruptura vem assim que ele está no chão *(exaustão e investida da fúria: substituído na 15L.3B.2)*; golpe sem efeito dá faísca e som.

| | Antes de 50% | Especial (DD) | Depois |
| --- | --- | --- | --- |
| **Glacial** | investida deixa rastro de gelo 4 s; metade dos pousos (EXP) lança 4 estilhaços nas diagonais, aviso 0,45 s | **Nevasca:** 2,5 s; todo o piso congela até o fim da batalha; flocos 15 s, um a cada 1,2 s, dano 18; ele segue vulnerável e atacando, sem pisão até o último floco | gelo permanente, sem rastros |
| **Vulcânico** | três bombas, uma onde Lyra estava; a cada 9 s ao menos (EXP) | **Erupção:** salta ao centro; 15 s imóvel e **imune**; gêiseres e rochas em três intensidades; espera o último gêiser fechar (cerca de 1 s) | cada parede: três poças em leque (nos cantos, espalhadas para dentro), 6 s (4,5 a 6 s esfriando, ainda ferem) |
| **Encouraçado** | dois tiros em pontos já registrados: 1 s, 0,6 s, 220 px/s, dano 24, explosão 32 | **Cerco Móvel:** uma volta inteira junto às paredes, 160 px/s, tiro para dentro a cada 0,4 s (0,6 até a 15L.3B.2), 250 px/s, dano 28; vulnerável; sentido sorteado | cada parede: dois tiros nas diagonais, 0,5 s depois |

- **Gelo:** a regra nativa (`desaceleracao` 0,95 por quadro de 1/60 s), corrigida para o FPS; não muda a velocidade, só a parada (cerca de 45 px). Atordoada, Lyra não desliza.
- **Poças:** dano, lentidão e Bota antilava nativos, pela posição de Lyra; a bota não protege de rocha nem de gêiser.
- **Cobertura:** o obstáculo que recebe a bala cai, mas protege daquela bala e da sua explosão.
- **Fumaça:** só desenho. Canhões 4 s, 32 a 96 px, até 60%; carapaça mais rala e breve; acúmulo limitado a 75%; balas desenhadas por cima.
- **Pisão** nunca é escolhido com perigo da variante ativo, e nenhum perigo nasce durante ele.
- **EXP (não pedidos):** danos de estilhaço 16, bomba e rocha 22, gêiser 26; raio de rocha e gêiser 28, avisos de 1,1 a 1,3 s; 34 px livres entre dois perigos vulcânicos; recarga da artilharia 7 s.

**Correções comuns:** piso raro do Santuário era de outro piso (Dungeon_A5 3,13, borda marrom) → 3,12; recortes de obstáculos aparados até a base visível (sobravam até 28 px nas colunas de `Dungeon_C`); salto só com a sombra, que chega ao raio de 72 px pouco antes do impacto; **contato após o pisão:** se ela recupera o comando encostada nele, o contato espera ela sair, por no máximo 0,6 s; se fica, fere. **P (só registrado):** Balthor usa o mesmo 3,13 como ladrilho raro do Santuário (`AdventureBalthorAtlas`, `labs/balthor-arena/finish.js`).

**Medido** (Lyra roteirizada que só desvia, velocidade básica, sem equipamento, 3 min por luta, 5 sementes por variante, 30/60/144 FPS): 0 a 3 golpes sofridos por luta. Não é avaliação humana.

## 15L.3B.2 (30/12/2026) — ajustes e as seis variantes completas, só no laboratório
Parte das regras mudou na 15L.3B.3 (abaixo), que prevalece. CA em Node e em Edge/LibreWolf headless.

**Regra dos 50%, comum às seis — DD:** atingido numa investida da fúria temporária, ela termina na parede, as outras são canceladas, a irritação zera e vem o especial. Atingido na **exaustão**, ela vai até o fim, ele segue vulnerável e pode ir abaixo de 50% com o mínimo de 1 de vida *(30% desde a 15L.3B.3)*; ruptura e especial vêm ao terminar. Fora disso, piso de 50% até a ruptura. Cruzando também 30%, a fúria permanente espera o especial (e as muralhas, no Ancestral). Cada especial uma vez.

**Ajustes — DD:** flocos 48 a 64 px, com contorno azul-escuro; rastro de borda irregular, mesma largura útil; Cerco a cada 0,4 s; golpe no Vulcânico imune dá faíscas, vapor, rachaduras acesas e som curto, sem número.

| | Antes de 50% (DD) | Especial (DD) | Depois (DD) |
| --- | --- | --- | --- |
| **Cristalino** | **Formação:** 50% dos pisões, três cristais perto de Lyra, depois que ela recupera o controle; sólidos, máximo 6; quebram com espada, magia, Erupção e investida; sem XP, item nem carga | **Ressonância:** seis cristais grandes indestrutíveis; ele só anda, vulnerável; três salvas a cada 4 s, quatro cristais sinalizados; esfera inofensiva vira projétil de 150 px/s, dano 20, três ricochetes (paredes externas e cristais grandes) | cristal partido por **investida** solta oito estilhaços; por Lyra, nenhum |
| **Ancestral** | **Raízes:** 1,2 s de aviso no lugar de Lyra; dano e até 1,5 s sem andar (golpeia e lança); pode cortá-las | **Domínio:** quatro muralhas, 8 s crescendo, 8 no máximo (metade da área), 4 recuando; dano 15, empurram, derrubam obstáculos; sem pisão nem raízes; trechos queimam com magia (carregada = mais), espada com chama e Erupção, e ficam abertos | plantas só em restos de obstáculos, tentativa a cada 5 s, 2 + 2, 10 s por lugar *(3 brotos, 2 s, 4 + 4, 5 s desde a 15L.3B.3)*. **Rasteira:** prende até 2 s. **Carnívora:** 60 de vida, 48 px, 0,6 s, dano 18, 3 s, cura 40 só se feriu |
| **Sagrado** | **Pilares:** três, a cada 0,8 s, 1 s de aviso, 64 px, dano 22 | **Julgamento:** cinco padrões e a inversão do último; fora da luz dourada fere *(invertido na 15L.3B.3)* | investida: 30% comum, 35% **Eco** (repete 2 s depois, dano 18, não quebra nem irrita), 35% **Travessia** (some 0,4 s, avisa 0,8 s, volta no outro eixo pelo lado mais longe; só o último choque conta). Fúria permanente alterna os dois; a exaustão conta depois do último eco |

- **EXP (não definidos no pedido):** cristal emerge 1,1 s após o atordoamento, vida 30, dano 16; estilhaço 170 px/s, dano 14; esfera 260 px/s; raiz dano 12, vida 30, recarga 8 s; espinho fere de novo a cada 3 s; queima de raio 5, 26 e 52 px; rasteira vida 20; broto avisado 1,2 s; pilares recarga 9 s; julgamento dano 24, avisos 2,2/2/2,8/2,4/2,2 e inversão 2,2 s (o pior caminho até a luz, a 135 px/s, leva no máximo 1,96 s).
- **Consequências a confirmar pelo usuário:** na fúria permanente só há investidas, logo não vêm raízes ou pilares (cristais: resolvido na 15L.3B.3); obstáculos comuns não param os projéteis da Ressonância.
- **Alvos de Lyra** (cristais, raízes, plantas): inimigos nativos invocados, em `utils/AdventureBehemothTargets`, que nunca "morrem" como inimigo (nada contam nem dão). Desenho das três variantes em `utils/AdventureBehemothGrowthView`.
- **Simulado, não é avaliação humana:** Lyra automática com vida finita venceu em alguma semente com as duas montagens, menos no Cristalino físico (3 derrotas) e no Glacial (sem fim em 7 min: a regra que a conduz não compensa o escorregão; sem gelo a física vence, e golpes alinhados ferem no gelo como fora dele). Nada foi ajustado por isso.
- Testes: `behemoth-variants.test.js` (regras das três novas) somado aos três anteriores. As variantes antigas dão o mesmo traço de antes em 45 simulações, salvo cinco em que 50% cai numa investida da fúria. Material em `BlueMoon-comparacoes\15L.3B.2`.

## 15L.3B.3 (31/12/2026) — refinamentos, só no laboratório
Aprovada pelo usuário em 31/12. CA em Node e em Edge/LibreWolf headless. **Prevalece sobre a 15L.3B.2.**

- **Fim da luta — DD:** o curso continua a ser chamado depois da derrota (pela apresentação), e o tema plantava de novo. Agora, em `derrota`, `AdventureBehemothBattle` chama só `theme.fade` (derreter gelo, esfriar poças); nunca `tick`. Todo tema novo deve pôr regra em `tick` e só apresentação em `fade`.
- **Piso da exaustão — DD:** quando a exaustão que cruza 50% antecede o especial, a vida para em **30% da máxima** (era 1); o número mostra só o dano efetivo; some na entrada do especial e não volta.
- **Plantas — DD:** três brotos ao fim da retração (os dois tipos), depois um a cada 2 s, 4 + 4 com os brotos *(4 brotos, 1,5 s, 5 + 5 desde a 15L.3C)*, entulho livre após 5 s; seguem na fúria permanente, sem Raízes. **EXP:** depois de qualquer soltura, 1 s em que nada volta a prender Lyra; nem rasteira durante o pisão ou com raízes ativas.
- **Julgamento — DD:** a **luz fere, a sombra protege**; mesmo desenho; `PLACES` é a luz e serve ao desenho, ao diagnóstico e ao dano. *(Centro dos pés desde a 15L.3C.)*
- **Cristalino — DD:** na fúria permanente, cada impacto na parede tenta dois cristais, até seis com os que vão nascer. **EXP:** aviso de 1,1 s, a 54 px ou mais de Lyra.
- **Arte do Ancestral — protótipo, P:** folhas do usuário, sem alteração. **32 px** nas muralhas e na queima (o trecho queimável tem 32 px), **48 px** nas plantas (laço da rasteira em 32 px, nos pés de Lyra). O canto da linha 5 vale só na muralha fina; depois, a curva da linha 11. O painel troca as duas escalas. A abertura vale a partir do primeiro quadro; a queima é só desenho.
- **Correções achadas:** encostar na lateral de uma abertura queimada atirava Lyra para fora dela; cenários com arena cheia podiam começar com Lyra dentro de um pilar.
- **Sons — DD:** ouvidos e aprovados pelo jogador; não mudar escolhas, volume nem tempo.
- **Entulho não limita a pressão:** em 11 lutas simuladas do Ancestral que chegaram à retração, 12 a 16 pontos de entulho (um por casa do obstáculo) no fim dela (12 a 17 na fúria), 3 brotos na hora, 3 ou 4 plantas aos 5 s, 5 a 7 aos 10 s, e o teto de 8 quase todo o tempo da fúria. O que não apareceu foi contato: 0 a 2 capturas por luta e nenhuma cura (o roteiro desvia do que vê).
- **Simulado, não é avaliação humana:** Ancestral 10 vitórias em 12 (físico 6 em 6, mágico 4 em 6); Cristalino 1 em 6 (só mágico). Nada foi ajustado por isso.
- **Quadro de 261 ms na erupção:** não se repetiu. No Edge há picos (até 130 ms) só na primeira execução com perfil vazio, sempre nos mesmos instantes, com ou sem captura: é o processo de vídeo do navegador (`addRenderPass` junto de uma tarefa do Dawn; compilação no primeiro uso é inferência), não o código do jogo. Reaberto com o mesmo perfil (uma tentativa), nenhum quadro passou de 40 ms. LibreWolf: pior 50 ms. Os quadros de 50 a 78 ms no reinício da cena são do `passo` do jogo. Nada otimizado.
- Testes: `behemoth-battle` (30), `-themes` (27), `-variants` (27), `-fight` (55). Mudaram por regra revogada: piso de 1, 2 + 2 plantas a cada 5 s, sombra que feria, fúria sem cristais novos. Material em `BlueMoon-comparacoes\15L.3B.3`.

## 15L.3C — integração ao Modo Aventura (31/12/2026)
Sem commit. **M (usuário): 15L.3B.3 aprovada** (seis variantes, apresentação, dificuldade geral, arte do Ancestral, sons; Cristalino fica como está). CA em Node e Edge/LibreWolf headless; **P: avaliação manual da integração.**

- **Sorteio:** uma entrada `behemoth`, F1, peso padrão, sem chance a mais pelas variantes: 25,08% em 200 mil seeds (Talos 24,83, Vesper 25,16, Balthor 24,94).
- **Forma pelo tema** (`forms`/`formOf`): `fortaleza`, `cavernas`, `ruinas`, `santuario`, `vulcao`, `neve`. **O gerador só tem `fortaleza`: natural é só o Encouraçado**; as outras cinco, por `bmBossId=behemoth&bmBossTheme=`.
- **Seeds naturais (1 a 40):** Behemoth 2, 4, 10, 27, 29, 32, 35; Balthor 3, 5, 9, 15, 19, 22, 24, 34; Talos 6, 8, 14, 21, 23, 25, 28, 33, 37, 38, 40; Vesper as outras. Iguais em sync e Worker (2, 4, 10). Seeds antigas de outros chefes podem ter mudado de chefe.
- **Ancestral — DD:** 10 plantas, 5 + 5, uma a cada 1,5 s, quatro brotos na retração; lugar e tipo sorteados com peso para longe de plantas e brotos (preferência, não desenho fixo).
- **Julgamento — DD:** decide só o centro dos pés; a inversão é a negação exata, então parada ela nunca escapa dos dois últimos. O desenho segue células de 4 px: até 2 px de diferença nas faixas verticais e nos anéis.
- **Valores efetivos:** vida 2000, Defesa 25; não há escala global de chefe. Prêmio igual ao dos outros (1000 XP, baú azul).
- **Chegada** *(sem conversa até a 15L.3C.1, ver abaixo)***:** ele entra, urra e a luta começa. Portão norte: o nativo da Fortaleza, nas seis formas (EXP). Ele não tem retrato nem falas; música provisória, a de Talos.
- **Diagnóstico:** `bmBossMoment=limiar|furia|vitoria|derrota`, `bmBossAttack=investida|pisao|salto`.
- **Correção comum:** ao sair da sala no meio de uma luta, o encontro solta `scene.boss`.
- **P:** música própria; portão por tema; avaliação manual.

## 15L.3C.1 — diálogos e personalidade (31/12/2026)

- **DD (usuário):** as seis variantes estão aprovadas manualmente. O Behemoth comum é um animal e **nunca fala**, de propósito: prepara a surpresa do Rei Behemoth (ver 06). Quem narra é Lyra; ele responde com o rugido e o corpo.
- **Introdução:** ele para na toca, Lyra fala, ele urra (o mesmo rugido da chegada, uma vez), ela responde, a luta começa. Pular a primeira fala mantém o rugido e dispensa a resposta. **Vitória:** duas falas, com 1,2 s de silêncio entre elas; o corpo some no tempo de sempre, contado do golpe; prêmio só depois, com os botões soltos.
- **Falas breves:** primeira fúria temporária, especial da forma e fúria permanente, uma vez cada por luta. Prioridade: especial, permanente, temporária. Sem fila: a menos importante se perde. Saem do acontecimento real do curso (`CUES` em `BehemothFight`), não da vida; no Encouraçado, do primeiro tiro do Cerco (ele antes caminha até a parede); no Vulcânico e no Ancestral esperam 0,6 s, para que se veja primeiro.
- **CA:** textos em `model/AdventureBossDialogues.js` (`intro`, `reply`, `final`, `asides`); `utils/AdventureAsides.js` é o componente reutilizável (faixa livre da HUD sob a barra do chefe, 2,5 a 3 s, não bloqueia nada). Outro chefe usa: `asides` nos textos e `brain.aside(id,{priority,delay})`. `style.react` no `BossRuntime`: o chefe responde com o corpo entre `intro` e `reply`. `defeat.since`: duração contada do golpe. `BossRuntime.silence`, chamado por `GameOver.beginDeath`, corta a fala na morte (a cena congela ali e a caixa ficava na tela).
- **Laboratório:** opção "Falas breves de Lyra"; cenários `fala-furia`, `fala-especial`, `fala-permanente`, `fala-derrota`; introdução e vitória por links para o jogo. **P:** avaliação manual das conversas.

## Código e testes
- `behemoth-combate-lab.html` lê o `index.html`, que carrega (desde a 15L.3C) `model/AdventureBehemoth{Catalog,Arena,Battle}` (valores e variantes; geometria e composições; curso puro), `model/AdventureBehemothThemes` e `utils/AdventureBehemothThemeView` (regras e desenho do que só uma variante faz; uma entrada por variante, chamada em pontos fixos do curso), `utils/AdventureBehemoth{Fight,Art,View,Atlas}` (estilo `colosso` do lutador nativo; recortes; desenho) e `labs/behemoth/` (`options`, `sounds`, `lab`, `panel`, `recursos/`), a única parte que só o laboratório tem. Sons do jogo em `model/AdventureBehemothSounds`; recursos em `assets/`.
- `boss-behemoth.test.js`: a integração, pelo encontro real.
- `behemoth-battle.test.js` (regras puras, 30/60/144 FPS) , `behemoth-themes.test.js` e `behemoth-variants.test.js` (regras das variantes) e `behemoth-fight.test.js` (motor do jogo; aceita `1/5` a `5/5`, ou parte do nome de um caso, para rodar em paralelo).
- Recursos: gerados por `15L.3B.3\scripts\recursos.py`. Em `Dungeon_C`, as colunas 1 × 3 têm o tampo separado, na linha 6. O piso vulcânico é o miolo do bloco 2 × 2 de `caverna B`, em 551,179: usar os ladrilhos inteiros traz as bordas escuras. Em Cavernas, o ladrilho comum e o raro trocaram de papel (o manchado agora é o raro).
