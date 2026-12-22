# Testes do Blue Moon

Node.js 22 ou superior, sem dependências externas. Executar na raiz do repositório.

```powershell
node tests/run-all.js --list
node tests/run-all.js
node tests/run-all.js --suite mirrors,abyss
node tests/run-all.js --suite adventure
node tests/run-all.js --suite integration --reference
node tests/run-all.js --output ../BlueMoon-testes.json
```

- `core/game-loader.js`: carrega os scripts e o HTML reais em VM com canvas, áudio, eventos e entrada simulados.
- `core/native-runner.js`: cria uma masmorra real, verifica invariantes e produz hash do estado, tags, espelhos, abismos e demais dados. `createRunner(root)(seed, rooms, control)`; `control=true` desabilita os espelhos. Opções `skipMirrorLab`/`skipMirrorDiagnostics` para testar independência.
- `mirrors/`, `abyss/`, `mechanics/`, `agents/`, `adventure/`: testes unitários e de runtime. Os dois antigos caminhos de runner são aliases de uma linha para o núcleo, não executores duplicados. Os seeds de teste existentes mantêm seus nomes literais para não alterar a referência determinística.
- `adventure/mode.test.js`: valida a seleção de modos, a sala experimental, colisões, ações básicas, retorno, reinicialização e isolamento do fluxo tradicional.
- `integration/dungeons.test.js`: 16 casos (394 salas), incluindo controles e recusas. `--reference` compara o resultado com os hashes do relatório 4E.4 aprovado. Os testes também são executáveis sem essa flag, permitindo mudanças intencionais.
- `legacy`: executa os seis scripts de regressão originais, modernizados em 4E.5B. `core/isolated-loader.js` carrega dependências reais de colisão (incluindo PitFallSystem) e do labirinto; `core/projectile-fixtures.js` compartilha fixtures e a função real de desenho. Nenhum teste exige instaladores antigos. Scripts de patch históricos permanecem fora da execução. Falha ou ausência de qualquer um dos seis scripts faz a execução geral retornar código diferente de zero.
- Contratos certificados: espinho 24×24, pés 10×10, projéteis atravessam tipos -1/8/9, param e dissipam em paredes por 0,35 s, caixas Sokoban tipo 7 com interpolação visual. Estes valores estão no código de produção anterior à refatoração, não são mudanças de balanceamento. As verificações de renderização usam canvas simulado.

## Recompensas da Aventura

- `node tests/adventure/reward-history.test.js`: entrega, histórico e dependências funcionais. `--mount-rewards` verifica chaves, botas e alavancas em espinhos/labirinto de canto e a preservação de entrega após resolução em Sokoban e Mímico. `--lever-runtime` restringe às alavancas de alternância.
- `node tests/adventure/reward-browser.test.js`: abre o jogo via HTTP em Chromium headless e compara o pacote do Worker real com o planejador síncrono, além de verificar movimento durante o planejamento, publicação e entrada na dungeon. Usa Edge no caminho padrão do Windows ou `chromium` no `PATH`; defina `BM_CHROMIUM` para indicar outro executável.
- `node tests/adventure/reward-browser.test.js --lever-runtime`: valida a alternância na seed 2019 e a drenagem na seed 2024. Em `bmAdventureLever=local`, os espinhos ficam no **Mapa 2** (`mapId: 1`) e a alavanca convencional no **Mapa 3** (`mapId: 2`). As alavancas de recompensa de espinhos aparecem desde a entrada, nas respectivas âncoras do plano. `BM_TEST_ORIGIN=http://127.0.0.1:8773` permite executar contra um servidor existente.

## Benchmark de masmorras

```powershell
node tests/benchmarks/dungeons.js
node tests/benchmarks/dungeons.js --count 3 --output ../BlueMoon-benchmark-smoke
node tests/benchmarks/dungeons.js --retry-errors
```

Padrão: seeds 1 a 100, tamanhos 12, 30 e 40, 300 casos. Saída externa ao projeto (`../BlueMoon-benchmark`): `BlueMoon_regressao_checkpoint.json` e `BlueMoon_regressao_relatorio.json`. Reexecutar o mesmo comando retoma o checkpoint. Ctrl+C solicita parada após o caso corrente. Não apague o arquivo de lock enquanto houver outro processo. Caso tenha certeza de que ele foi encerrado abruptamente, apague apenas o `.lock`. Alterações no código, parâmetros, Node ou ambiente exigem outra pasta de saída. `--retry-errors` repete somente erros. `--no-reference` permite uma nova campanha com alterações intencionais; use outra pasta. A referência histórica compara campos registrados no relatório 4D.2C por seed, sem tempos (não havia hash do estado completo naquele relatório). O benchmark atual registra também `stateHash` e `abyssRooms`, permitindo futuras comparações mais amplas.

## Adicionar testes

Crie um teste no diretório da responsabilidade, exporte uma função que receba `root`, retorne somente resultados serializáveis e use `node:assert/strict`. Registre a suíte no `run-all.js` se necessário. Para integração use `require('../core/native-runner').createRunner(root)`; não copie o loader. Mantenha seeds reprodutíveis; nunca inclua tempo medido no hash determinístico. A geração em VM não substitui validação de input, áudio, renderização ou gameplay no navegador.
