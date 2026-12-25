# Estado em 23/12/2026

## Convenções
**VM** = validação manual relatada pelo usuário; **CA** = certificação automatizada; **DD** = decisão de design; **P** = pendência; **EXP** = hipótese experimental; **H** = histórico, conferir vigência.

## Duas bases distintas
- GitHub consultado em leitura: `main`, commit `731cc3af659f8746b8f1ad677e3677cf14bf6a0a` (17/12).
- Local verificado: `5021a76`, sobre `ca32306` (correções dos puzzles até a retificação R1); alterações até 15B.1 na árvore de trabalho, sem commit/push.
- CA: espinhos e labirintos de canto disponibilizam recompensas originais e substitutas desde montagem. Sokoban, espelhos e mímico mantêm resolução nativa. Labirinto de passagem sem recompensa material.
- CA: correção da seed 2024 (drenagem) e 2019 (alternância); alavanca só altera terreno por espada. Sem conclusão artificial por travessia.
- P: validação presencial de áudio, aparência, joystick, Edge/LibreWolf normais. Campanha ampla 14F.3A não repetida; testes focalizados passaram. Usuário indicou que aparentemente o problema dos espinhos foi resolvido, não equivale à certificação física completa.
- CA: 14F.4B vincula recompensas funcionais a puzzles existentes na primeira fase da Aventura padrão. Seeds 113, 55 e 7 equivalentes em sync/Worker; seed 10 exercitou a alternativa após recusas. Ver 03, 07 e `C:\sokoban\BlueMoon_Aventura_14F4B_relatorio.json`.
- CA: 14F.4B.1 prefere âncoras centrais para espinhos e espelhos; corrige as alavancas de 113/55 e a entrega animada de espelhos. As duas seeds mantiveram os vínculos naturais; foram testadas com Worker no Edge. Ver `C:\sokoban\BlueMoon_Aventura_14F4B1_relatorio.json`.
- 14F.4B.1R1 (retificada em 22/12): renderização da drenagem acima dos espinhos, centralização do sprite/hitbox 24×24 no sprite (inclusive 32×32) e acionamento apenas por contato físico da lâmina nativa com os pixels visíveis da alavanca; regras de célula central e pés sobre espinho central foram removidas por decisão explícita. Ver `C:\sokoban\BlueMoon_Aventura_14F4B1R1_retificacao_relatorio.json` e o relatório R1 original.
- CA focalizada: 14F.4C distribui poções e corações elegíveis em puzzles da Aventura; sync/Worker coincidiram em dois casos no Edge headless. Ver 03.
- CA focalizada: 14F.4D integra ofertas de habilidade e evolução ao seletor e à entrega nativa dos puzzles da primeira fase; duas ofertas no máximo, com aquisição somente por confirmação. Ver 03.
- CA unitária: 14F.4E parametriza F1–F6, congela o histórico de entrada, compensa ofertas não disponibilizadas e protege a variedade. Sem novas transições; ver 03.
- CA unitária: 14F.4F aplica a névoa à recompensa inteira no labirinto de canto e reserva a última fonte comum contra vínculos opcionais. Seed 113 mantém chave e alavanca obrigatórias; ver 03.
- CA unitária: 14F.4G adiciona mínimo configurável por fase (F1=1; demais sem mínimo) após o sorteio natural, com seleção determinística entre elegíveis e déficit registrado sem criar puzzles ou oportunidades. Preserva 50%, limite 2, vínculos, adiamento, histórico e compensação; ver 03.
- CA integrada 14F.5: 100 fases naturais (56 mínimo natural, 43 por garantia, 1 déficit sem elegível na seed 1076 e 0 violações), determinismo 10/10, sync/Worker 5/5 e regressão Tradicional aprovada. Escopo restrito a planos/publicação de F1 e testes existentes; ver `C:\sokoban\BlueMoon_Aventura_14F5_relatorio.md`.
- CA focalizada 14F.5R1: mínimo de habilidade tornou-se estrutural nos planos publicados; candidatos/fallback abaixo do mínimo são recusados. 1076 agora tem habilidade nos espinhos; 113 mantém chave e alavanca vinculadas. Sync/Worker 2/2 em Node. P: validação manual.
- CA integrada 14F.5R2: mesma amostra da 14F.5, 100/100 fases publicadas com oferta, zero violações, determinismo 10/10 e sync/Worker 5/5. Só a seed 1076 mudou a composição/recompensa. Comparativo em `C:\sokoban\BlueMoon_Aventura_14F5R2_relatorio.md`.
- **14F encerrada em 23/12/2026** com a 14F.5R2. Contrato vigente: toda fase publicada deve atingir o mínimo de ofertas de habilidade configurado (`AdventureSkillOfferPolicy`: F1=1, F2–F6 sem mínimo); candidato ou fallback abaixo dele não pode ser publicado. A 15A é inventário para a 15B, sem alteração de código nem novas validações.
- CA focalizada 15B.1: mímico de passagem no catálogo e na publicação da Aventura F1, com o mesmo ticket do mímico de canto. Seed 1012, Fortaleza D3 tático: passagem natural N1 no mapa 2 (`mapId=1`), sync/Worker equivalentes e persistência na revisita; N2–N4 testados no planejador. P: validação manual; ver 02.
- CA focalizada 15B.2 (23/12): barreiras de canto e passagem no sorteio da Aventura F1 (7 famílias). Seeds Fortaleza D3 tático: canto 9 (mapa 2), passagem 8 (mapa 2); sync/Worker iguais em Node. **A sétima família muda a composição de seeds anteriores** (ex.: 113, 1012, 2002, 1076); URLs registradas antes da 15B.2 não reproduzem necessariamente o mesmo cenário. P: validação manual e navegadores; ver 02.
- CA focalizada 15B.3 (23–24/12): disparadores hostis (tiroE) de canto e passagem no sorteio da Aventura F1 (**8 famílias**). Seeds Fortaleza D3 tático: canto 3 (mapa 4), passagem 1 (mapa 2); sync/Worker iguais em Node. **A oitava família muda de novo as seeds**: URLs atualizadas de 15B.1/15B.2 em 02. P: validação manual e navegadores.
- CA focalizada 15C (24/12): baús de recompensa na Aventura (`model/AdventureChest.js`); detalhes e seeds em 02. P: validação manual Edge/LibreWolf.
- M (usuário, 24/12): 15C aprovada em abertura, som, animação, deslizamento e demais mecânicas; refinamento de tamanho e desaparecimento na 15C.1 (CA focalizada; P: validação manual). Ver 02.
- M (usuário, 24/12): 15C.1 validada em runtime e aprovada. 15D.1 validada em runtime e aprovada. 15D.2 validada em runtime e aprovada. CA focalizada 15D.3 (escudeiro contorna quinas, ver 04); P: validação manual. CA focalizada 15E.1 (sprites de tesouro por categoria, ver 04) e 15E.1.2 (bota antilava sem exigir lava vista, ver 03); 15E.1.3 (baús centralizados, sprite por categoria, ver 04) e 15E.1.4 (tesouros 1,5×). P: validação manual, nada de 15E.1 aprovado em runtime.
- M (usuário, 24/12): 15E.2A e 15E.2B aprovadas. 15E.2C validada manualmente. 15E.3A (auditoria de atributos, ver 04; decisões de equipamentos, ver 01) concluída sem código; 15E.3C (catálogo básico e atributos naturais, ver 04) validada manualmente pelo usuário. 15E.3C.1 (sprites de equipamento no menu): CA; P: validação manual. 15E.4A (plano de equipamentos F1, sem entrega em runtime, ver 04): CA. 15E.4A.2 (puzzle de canto extra na F1, ver 04): CA; P: validação manual. 15E.4A.3 (inimigos circulam nas barreiras): M, validada. 15E.4B (equipamentos entregues pelos puzzles) e 15E.4B.1/4B.2 (conclusão sem exigir equipar; barreiras concluem ao abrir o baú, ver 04); 15E.4C auditoria da F1 (observações e problemas em 07); 15E.4D falha de lava das botas do Sokoban: CA; P: validação manual; 15E.4E lava rara/tesouro variável: CA; P: validação manual; 15E.4E.1 lava ambiental: VM; 15E.4E.2 queda nos buracos: CA; P: validação manual: CA; P: validação manual. Chefes e lojas ainda sem dinheiro.
- P: validação presencial da 14F.4C, da 14F.4D e da 14F.4G (seed 6). Afinidades ficam para balanceamento futuro.

## Índice
- 01: visão e decisões de design
- 02: geração e puzzles
- 03: obstáculos e recompensas
- 04: combate, progressão e UX
- 05: arquitetura e testes
- 06: planejamento e pesquisa
- 07: histórico e pendências
- 08: fontes e manutenção

## Revisão 2 da memória — 22/12/2026
Revisão documental orientada à redução de retrabalho no OpenCode/Codex. Era anterior à implementação local da 14F.4B.
- 09: fluxo de trabalho e leitura seletiva
- 10: matriz de contratos e regressões
- 11: protocolo incremental de manutenção e passagem de contexto
- 12: histórico desta revisão
