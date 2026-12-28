# Arquitetura e testes

## Código remoto inspecionado
Base `731cc3af659f8746b8f1ad677e3677cf14bf6a0a`.
- `model/AdventureObstacleSelectionPolicy.js`: VERSION 14E5C1-v1, RNG local por versão/seed/phaseId/budget; sorteia família antes de modo para não enviesar famílias com mais modos. Famílias lava, key-door, lever. Pesos de quantidade para budget 2: [25,55,17,3]; budget 3: [20,50,24,6]. Modos lava spatial/optional 30 cada, focus/drain/drain-puzzle/drain-unlock 10 cada; chave mandatory/optional 35 cada, serial/independent/cycle 10 cada; lever local 100. Máximo cinco tentativas, termina com fallback vazio. Isto é política de obstáculos, não distribuição natural de recompensas 14F.4.
- `model/AdventurePhasePublication.js`: stage exige sessão pristine, identidade válida, phaseId 0, seed e topologia equivalentes, joint mode compatível; prepara nova sessão sem mutar a existente. Autoridade runtime na WeakMap do chamador. Não extrapolar para publicação multifase já implementada.

## Worker
CA histórica 14C8C: Worker clássico persistente, fila serial, publicação atômica. Thread principal mantém cena, portais, recompensas e revisitas. HTTP mesma origem (file: não serve). Nove casos equivalentes sync/Worker Edge e LibreWolf. Mímico N4 seed 1028: 1,22 s Edge e 1,57 s LibreWolf; Lyra respondeu a 3–4 inversões durante cálculo. Medir montagem completa/fade, não apenas solver. Rejeitar resultados obsoletos após reinício; portal fechado até publicação.

## Comandos relatados (conferir existência na árvore local)
```sh
python -m http.server 8773 --bind 127.0.0.1
node tests/adventure/reward-history.test.js
node tests/adventure/reward-history.test.js --mount-rewards
node tests/adventure/reward-browser.test.js --lever-runtime
node tests/adventure/puzzle-reward-spatial.test.js
node tests/adventure/mirror-runtime.test.js
node tests/adventure/maze-passage-runtime.test.js --unit-only
node tests/run-all.js --suite integration,legacy
node tests/ui/permanent-items.test.js
git -c core.safecrlf=false diff --check
```
CA 14F.3D: testes selecionados Tradicional passaram (16 masmorras, 108 casos de itens permanentes); quatro pacotes Worker equivalentes à referência. Revalidação focalizada de montagem passou; servidor isolado da suíte evitou carregamento incompleto/timeout observado na porta 8773. Não afirmar nova execução integral após correção.

## URLs dirigidas
Prefixo `http://127.0.0.1:8773/index.html?`, entrar Jogar → Modo Aventura. Alternar `bmAdventurePlanning=worker` e `sync`.
- `seed=2024&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureKeyDoor=reward-mandatory&bmAdventureLava=reward-lever&bmAdventurePlanning=worker`
- `seed=2019&bmAdventureTheme=santuario&bmAdventureDifficulty=4&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureLever=reward-local-spikes&bmAdventurePlanning=worker` (repetir com `local`).
- `seed=2002&bmAdventureTheme=cavernas&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureKeyDoor=reward-mandatory&bmAdventureLava=reward-optional&bmAdventurePlanning=worker&bmAdventureConsumables=demo`
- `seed=1&bmAdventureTheme=fortaleza&bmAdventureBudget=tactical&bmAdventureConsumables=demo&bmAdventurePlanning=worker`
- Decoração 15I.3 (porta 8775, `index.html`, `&bmAdventureIntro=0&bmAdventureDecoration=1`): `seed=4&bmAdventureTheme=fortaleza` (galeria no mapa 1; quatro colunas em 1→2→6), `seed=3&bmAdventureTheme=fortaleza` (quatro colunas no mapa 1), `seed=9&bmAdventureTheme=fortaleza` (cerimonial em 1→2→3). Acrescentar `&bmAdventureDecorationDensity=low|high`, `&bmAdventureDecorationVolumes=0` ou `&bmAdventureDecorationDebug=1`.
- Trono e biblioteca (porta 8775, `&bmAdventureIntro=0`): `seed=96&bmAdventureTheme=fortaleza` (trono no mapa 1, com passagem atrás), `seed=15&bmAdventureTheme=cavernas` (trono no mapa 1, biblioteca no 2), `seed=28&bmAdventureTheme=fortaleza` (biblioteca no mapa 1), `seed=9&bmAdventureTheme=ruinas` (biblioteca no mapa 1).
- Escadarias 15I.3B (mesma base, `bmAdventureDecoration=1`): `seed=3&bmAdventureTheme=fortaleza` (mapa 1: colunas para a transparência e escada de pedra), `seed=6&bmAdventureTheme=santuario` (mapa 1: escada com tapete e candelabros), `seed=3&bmAdventureTheme=ruinas` (mapa 1: duas escadas de pedra), `seed=6&bmAdventureTheme=fortaleza` (cerimonial em 1→2), `seed=5&bmAdventureTheme=ruinas` (estátuas e três passagens em 1→2). `&bmAdventureDecorationStairs=0` compara sem escadas.
- Antessala 15I.4 (porta 8775, `index.html`, decoração já ligada por padrão): `seed=3&bmAdventureTheme=fortaleza` (com prólogo), `&bmAdventureIntro=0` (direto na antessala), `&bmAdventurePlanning=sync|worker`. Nos testes, `BMTestOpenGate(scene)` espera o portão.
- Arquitetura oficial 15I.2B (porta 8775, `index.html`, `&bmAdventureIntro=0`): labirintos `seed=42&bmAdventureTheme=fortaleza` (canto N1), `seed=33&bmAdventureTheme=fortaleza` (canto N2), `seed=23` (passagem N1), `seed=55` (passagem N2); arena `seed=7` (mapa 3); lava com dreno `seed=21`; dissolução de Sokoban `seed=55` (mapa 6).
- Laboratório 15I.2 (porta 8775, página `architecture-lab.html`): `seed=85&bmAdventureTheme=fortaleza&bmAdventureIntro=0&bmArq=T` (`A` mapas atuais, `C` híbrida, `T` reserva com teto, `D` reserva completa; `&bmMaterial=calcada|fria|lajes`).
- Laboratório 15K.1A (porta 8775, `interlude-lab.html`): roda o `index.html` real numa Partida temporária e troca só sala, desenho, câmera e música. Parâmetros `bmInterlude` + `Layout=A|B|C`, `Portals=1|2`, `Material`, `Bridge=stone|cloud|hybrid`, `Tint`, `Portal`, `Color`, `Ornament`, `Aion=30|36|42`, `Ambient=0|1|2`, `Hud=0|compact|full`, `Talk=1`, `Debug=1`; painel recolhido no canto da página. Teste: `tests/adventure/interlude-lab.test.js`.
- Refúgio Astral (15K.1B): `model/AdventureRefuge.js` (geometria, áreas, movimento ambiente), `utils/AdventureRefugeArt.js` (camadas em memória e peças), `AdventureRefugeHUD.js` e `AdventureRefugeRuntime.js` (visita, Aion, portais). `AdventureBossRuntime` mantém a sequência das salas fixas e delega o papel `interlude`. O laboratório usa os três primeiros e guarda só as alternativas descartadas.
- Diagnóstico: `bmBoss=interlude` ou `results` com `bmRefugePortals=2`, `bmRefugeDebug=1`, `bmRefugeAion=0` (sem Aion), `bmRefugeHud=high` (só exibição), `bmRefugeRefine=0` ou lista de `floor,clouds,seal`; HP e Mana baixos com poções: `bmAdventureConsumables=demo`. Teste: `tests/adventure/refuge.test.js`.
- Memória de Aion (15K.2): `model/AdventureAionMemory.js` (dados e regras puras: `apply`, `context`, `milestones`, `read`), `utils/AdventureAionStorage.js` (uma chave do `localStorage`), `utils/AdventureAionRuntime.js` (elegibilidade, Partida, API da 15K.3), `utils/AdventureAionDiagnostics.js` (cenários e painel). Pontos de entrada: `AdventureMode` (início e fim), `AdventureRefugeRuntime.step` (encontro), `GameOver.beginDeath` (derrota).
- Chave `bmAdventureAionMemory`, esquema 1. Lê no início da Partida e em cada acontecimento; nunca por quadro. Texto defeituoso é copiado para `.recovery` antes de gravar; esquema futuro não é tocado; sem gravação, os acontecimentos ficam na sessão e são refeitos depois.
- Elegibilidade: qualquer parâmetro `bm*` torna a Partida dirigida (memória só da página), menos `bmAdventureIntro` e `bmAdventurePlanning=sync|worker`. Um parâmetro novo é diagnóstico até entrar em `ORDINARY`. Outras páginas, ferramentas do console e noclip também não gravam. Diagnóstico: `bmAionMemory=<cenário>` ou `1`, na chave `.diagnostic`. Teste: `tests/adventure/aion-memory.test.js`.
- Conversa com Aion (15K.3): `model/AdventureAionDialogues.js` (catálogo, condições e sorteio, puros), `utils/AdventureAionTalk.js` (aproximação, menu, limite). `AdventureBossRuntime` mostra as páginas e avisa se foram lidas até o fim; `AionRuntime.present` guarda no perfil (Aion) e na Partida (Lyra). Presença de Aion: propriedade `aion` da sala, decidida em `aionAfter` (`AdventureBossRuntime`). Sorteio com fluxo próprio, derivado do id da Partida. Cenários novos de `bmAionMemory`: `terceiro`, `lembrado`, `ineditos`, `repetidos`; o painel ouve qualquer diálogo, D01 a D15. Teste: `tests/adventure/aion-dialogues.test.js`.
## Chefes — 15J (27/12/2026)
- Dados: `AdventureBossCatalog`, `BossRooms`, `BossAttacks`, `BossAI`, `BossDialogues` (model). Execução: `AdventureEffects` (animações, parada, tremor), `AdventureBossFighter` (estados e ataques), `AdventureBossHUD`, `AdventureBossRuntime` (fluxo, música, recompensas, diagnóstico) (utils). Novo chefe = entrada no catálogo, arena e diálogo; tipo de ataque novo = entrada em `kinds` do Fighter.
- 15L: `model/AdventureBossPatterns.js` (geometria pura: voo, polígonos, trocas, fuga, Farsa) e `utils/AdventureBossPhantoms.js`, que só registra entradas nas tabelas do Fighter: `styles` (movimento), `kinds` (ataques) e `finales` (sequência com o HP em zero, pelo campo `finale` do chefe). Recoloração em memória por `recolors`. O Fighter e o Runtime não citam chefe algum.
- URLs de chefe (15L): `bmBossId=talos|vesper`; `bmBossAttack=` fangs, cortege, shuffle, swoop, cage, prophecy, crossing, farce; `bmBossEcho=80|85|90|100`; `bmBossTint=ember`; `bmBossFinale=0` pula a Farsa. Teste: `tests/adventure/boss-vesper.test.js` (seções por nome no primeiro argumento). `boss.test.js` fixa Talos.
- Teste: `tests/adventure/boss.test.js [seção]` (22 seções; rodar em paralelo). Testes que cruzam a fase usam `BMTestCrossBoss(scene, noInterludio)`.
- Diagnósticos (porta 8775, `seed=3&bmAdventureTheme=fortaleza&bmAdventureIntro=0`): `bmBoss=corridor|arena|results|interlude` (`results`: arena vazia e números ilustrativos, sem tocar no registro da fase), `bmBossAttack=smash|charge|arcane|volley|bombard|radial`, `bmBossHP=0.5`, `bmBossLevel=4`, `bmBossDebug=1`. No console: `BMAdventureBossRuntime.tools.half|kill|wall(cena1)`.
- Edge headless lê um controle físico conectado: neutralizar `navigator.getGamepads` nas automações.
- `tests/adventure/phase-music.test.js`: música por temática (quatro geometrias, continuidade, fade, chefe, reinício, título).
## Resultados da fase (28/12/2026)
- `model/AdventurePhaseStats.js`: uma ficha por fase, presa à Partida (`begin`, `add`, `tick`, `freeze`, `snapshot(scene, fase)`). Quem relata: `AdventureCombat` (dano), `AdventureProgression.awardEnemy` (mortes com XP), `BossRuntime.defeated` (chefe), `Scene.passo` (tempo), `AdventurePhases.swap` (início).
- `utils/AdventurePhaseResults.js`: só texto, desenho e comandos. `BossRuntime.results` abre no portão; `GameOver.tick` a executa no lugar da simulação e refaz a travessia ao fechar. Nome da temática: `title` do tema em `AdventureDecorationCatalog`; texto do chefe: nome, título e `fallen` no catálogo.
- Teste: `tests/adventure/phase-results.test.js [seção]`. `BMTestCrossBoss` confirma os resultados.
## Causa da morte (28/12/2026)
- `model/AdventureDeathCause.js`: dados simples presos à Partida; a primeira causa vale. `AdventureCombat` registra em `hurt`, `tickEffects` e `fall`; o Game Over só lê. `BMRun.cause` (Tradicional) não existe no Aventura: era a causa raiz.
- Fonte nova: um sprite que fere pode levar `_bmDamageSource` (`{type,id,name,detail}`), tomado na criação. Chefe: `AdventureBossCatalog.damageSource(chefe, ataque)`, já usado pelo corpo, golpes e projéteis do Fighter; chefe novo não mexe no Game Over. Efeito periódico em Lyra: passar `source.cause` ao aplicar.
- Diagnóstico `bmAdventureHP=N`: Lyra começa a Partida com N de HP (também ao reiniciar). Teste: `tests/adventure/death-cause.test.js [seção]`.
