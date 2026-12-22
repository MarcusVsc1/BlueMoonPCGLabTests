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
