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
- M (usuário, 24/12): 15E.2A e 15E.2B aprovadas. 15E.2C validada manualmente. 15E.3A (auditoria de atributos, ver 04; decisões de equipamentos, ver 01) concluída sem código; 15E.3C (catálogo básico e atributos naturais, ver 04) validada manualmente pelo usuário. 15E.3C.1 (sprites de equipamento no menu): CA; P: validação manual. 15E.4A (plano de equipamentos F1, sem entrega em runtime, ver 04): CA. 15E.4A.2 (puzzle de canto extra na F1, ver 04): CA; P: validação manual. 15E.4A.3 (inimigos circulam nas barreiras): M, validada. 15E.4B (equipamentos entregues pelos puzzles) e 15E.4B.1/4B.2 (conclusão sem exigir equipar; barreiras concluem ao abrir o baú, ver 04); 15E.4C auditoria da F1 (observações e problemas em 07); 15E.4D falha de lava das botas do Sokoban: CA; P: validação manual; 15E.4E lava rara/tesouro variável: CA; P: validação manual; 15E.4E.1 lava ambiental: VM; 15E.4E.2 queda nos buracos: VM; 15E.4F.1 arena dirigida: VM (seed 9); 15E.4F.1.1 orientação do necromante: CA; P: validação manual; 15E.4F.1.2 isolamento da arena: CA; P: validação manual; 15E.4F.2.1 arenas naturais: CA; P: validação manual (quantitativos aprovados e limite de 10% de células alteradas, erguidas + removidas, definitivo na F1; ver 04); 15E.4F.2.2 animação dos externos: VM. 25/12: arenas e equipamentos da F1 encerrados; 15F.1 (auditoria do abismo, sem código): decisões em 01, PD de implementação abertas. 15F.2 abismo de canto dirigido (`bmAdventureAbyss=1`, ver 02): CA; P: validação manual. Chefes e lojas ainda sem dinheiro.
- 25/12: correção do espaçamento nas arenas do Aventura (ver 04) validada manualmente pelo usuário (M). 15F.2 e 15F.3 validadas manualmente pelo usuário (M). 15F.4 (abismo no sorteio natural da F1, ver 02) com CA; validação manual pendente. Pendentes: abismo N2+; decisões da auditoria 15G.1 (XP do elite e carga de Ultimate por puzzle: **resolvidas na 15G.2**). 15G.1 (auditoria de XP/progressão da F1, sem código): puzzles confirmados sem XP. Não avançar ao gelo sem autorização. DD: escudeiro e necromante seguem sem separação (separação assimétrica só como possibilidade futura).
- 25/12: 15G.2 (XP e progressão da F1, ver 04) implementada com CA: XP base por espécie, elite 200%, HP perdido preservado ao ganhar máximo por nível/ponto, puzzles sem XP nem carga. Validação manual pendente. Próxima etapa não autorizada.
- 25/12: DD de dificuldade dos puzzles por fase F1–F9 registrada (ver 01), sem implementação. 15H.1 (auditoria geométrica do Abismo, ver 02) concluída sem código: nível não altera a geometria; a proposta de faixas foi superada pelas aprovadas na 15H.2.
- 25/12: 15H.2 (N1/N2 geométricos do Abismo, ver 02) implementada **só por configuração dirigida** (`bmAdventureAbyssLevel=1|2`), com CA; sorteio natural inalterado. P: N3/N4 e distribuição natural 75/25 não iniciados.
- 25/12: M (usuário): na validação manual da 15H.2, N1 e N2 mostraram pouca diferença visual e prática; a métrica M+G não está aprovada como solução definitiva. 15H.2.1 (auditoria de largura, ver 02) concluída sem código; larguras e terceiro eixo são proposta, aguardando decisão.
- 25/12: 15H.2.2 (largura variável do Abismo, ver 02) implementada **para experimentação, só dirigida** (`bmAdventureAbyssWidth=32|28|24|20`; com nível: N1 32, N2 24), queda nos pés da Lyra, arte alinhada e `bmAdventureAbyssDebug=1`. CA; sorteio natural inalterado. P: validação manual; larguras NÃO aprovadas.
- 26/12: M (usuário): 15H.2.2 validada em runtime — diferença de dificuldade entre larguras perceptível e satisfatória; queda pelos pés da Lyra aprovada. 15H.2.3 (acabamento orgânico das bordas, só desenho, ver 02) com CA; P: validação estética. Integração natural, demais famílias e N3/N4 não autorizados.
- 26/12: M (usuário): acabamento das bordas da 15H.2.3 aprovado em runtime. Integração natural futura do Abismo (N1 M+G 3–4 e 32 px; N2 M+G 4–7 e 24 px; sem inimigos próprios) segue pendente (ver 01).
- 26/12: 15H.3 (auditoria N1/N2 das sete famílias restantes, ver 02) concluída sem código. Sokoban e Labirinto não têm nível; Espinhos X/listras permitem abrir o baú sem pisar em espinho (headless). P: decisões do usuário e validação manual.
- 26/12: 15H.4A (Espinhos e recompensas sob perigo, só Aventura, ver 02; decisões em 01) implementada com CA headless: X fora do sorteio natural, sem atalho nas listras (cruz: ver linha seguinte) (a 15H.3 subestimou o alcance da espada). P: validação manual Edge/LibreWolf. A 15H.4B não foi iniciada.
- 26/12: revisão da 15H.4A: cruz volta à geometria original, centrada, isenta de atalho (DD em 01); corrigido defeito do certificado em salas com dimensão par (02). P: validação manual.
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
- CA (26/12/2026): 15H.4B/C dão N1/N2 efetivos a Sokoban e Labirintos da Aventura; (histórico: o natural seguiu N1 até a 15H.5). Ver 01, 02 e 07.
- M (usuário, 26/12/2026): 15H.4B e 15H.4C validadas em runtime. CA: 15H.5 (nível de puzzle sorteado por vaga na F1, Abismo N1/N2 integrado; ver 02), no commit 115caee; validação manual pendente. Próximas, sem iniciar: 15I decoração e 15J chefe da F1 (ver 01). M (usuário, 26/12): protótipos da 15H.6A aprovados com ajustes. CA: 15H.6B, prólogo e mensagens reutilizáveis no Aventura (`bmAdventureIntro=0` desativa; ver 01 e 04), sem commit; validação manual pendente.
