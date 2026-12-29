# Visão do jogo

- DD: preservar modo Tradicional, originalmente roguelike de puzzles; Aventura é Action Roguelike centrado na evolução de Lyra. Puzzles complementam combate e exploração, não devem dominar a progressão.
- DD: tema independente da dificuldade. Identidades geométricas reutilizáveis entre temas, não uma geometria exclusiva por sala. Fortaleza e ruínas percebidas como semelhantes; santuário e cavernas mais distintos.
- DD/VM: antessala inicial segura padronizada fora do grafo; primeiro mapa verdadeiro contém inimigos. Deslocamento entre mapas da mesma fase; sem retorno entre fases. Escadas espelhadas: descida à direita, subida à esquerda (VM). Não fixar âncoras sempre à direita.
- DD: Lyra ressuscita; confronto com Bruxa é invariante narrativo. Algoritmo sorteia premissas (motivações, moralidades, tom); IA contextualiza, não escolhe regras nem altera estado mecânico. Motivações absurdas são legítimas. Não persistir textos gerados pela IA; contexto temporário durante partida. A revisão 2 do design substitui manifesto/cache permanente proposto anteriormente.
- DD: NPC por fase para loja e narrativa; montagem/desmontagem de itens por área e explicação pela IA; NPC narrativo após chefe. Implementação não confirmada nesta síntese.
- EXP: formas da Bruxa, atos, revelações a cada vitória, final autoral, fragmentos narrativos, puzzles de dedução/persuasão. Quantidades e condições ainda abertas. Não tratar exemplos de 3/5/7 fases como requisitos.

## Equipamentos da Aventura — DD (usuário, 24/12/2026, 15E.3A)
- Quatro slots: Espada, Tronco, Botas, Bracelete. Lyra começa com espada comum +0 de ataque próprio baixo; os outros três vazios. Atributos absolutos efetivos iniciais preservados; percentuais normalizados (abaixo).
- Atributos fixos por item (sem sorteio). Raridades: comum, incomum, raro, épico, lendário; raridade imutável (inicialmente).
- Aprimoramento +0 a +3, referência aditiva 100/125/150/175% do valor +0 (DD, usuário, 15K.6; substitui 100/115/130/145%); valores de cada nível predefinidos no catálogo; aprimoram atributos, não efeitos especiais. Desde a 15K.7.1C a porcentagem é referência geral, não obrigação: nenhum atributo cai, ao menos um sobe por nível, e um híbrido pode manter outro (DD, usuário).
- Efeitos especiais: possíveis em épicos, obrigatórios em lendários; equipamentos funcionais são exceção à regra por raridade.
- Orçamento relativo de poder: 100/130/170/220/280% (referência de balanceamento, não multiplicador automático).
- Catálogo inicial: 48 itens, 12 por slot (3 comuns, 3 incomuns, 3 raros, 2 épicos, 1 lendário), incluindo a espada inicial. Comuns e incomuns (24) implementados na 15E.3C; raros, épicos, lendários e distribuição não autorizados.

### Atributos iniciais e espada comum — DD definitiva (usuário, 24/12/2026, pós-15E.3A)
Substitui propostas anteriores incompatíveis (preservar só o ataque; percentuais atuais; espada com Destreza). Implementada na 15E.3C (ver 04).
- Natural: HP 105, ataque físico 21, ataque mágico 23, defesa 15, mana 50, velocidade 100%, Destreza 100%, redução de recarga 0%.
- Espada comum inicial: somente ataque físico, +0 8, +1 10, +2 12, +3 14 (15K.6) (nível 1 total: 29). Demais slots vazios.
- A redução dos percentuais iniciais (velocidade 110→100, Destreza 120→100, recarga 5→0) é intencional: não compensar por outros mecanismos.
- Validação futura obrigatória: velocidade inicial de 100% compatível com puzzles de travessia, seus agentes e certificados.
- Revisar depois, sem corrigir agora: saturação prática da Destreza; impacto baixo da defesa; relação dano físico x mágico; puzzles não concedem XP de fato; equipamento substituído é descartado.

## Decisões de 25/12/2026 (15F.1, DD do usuário)
- Sem XP nem carga de Ultimate pela resolução de puzzles (definitivo, 15G.2): recompensas materiais e habilidades já são progressão própria.
- 15G.2: configuração padrão é a referência de balanceamento da F1; nível 4 é referência preliminar para o primeiro chefe, não meta. Recompensas acessíveis não exigem limpar todos os inimigos convencionais.
- Incorporar as famílias restantes do Tradicional antes do chefe.
- Abismo: puzzle de canto e de passagem, ambos elegíveis no sorteio natural da F1.
- Gelo: incorporar depois ao Aventura, fora do sorteio natural da F1 (razões temáticas); disponibilidade futura segue a identidade das fases.
- Arenas e distribuição procedural de equipamentos da F1: encerradas.
- 15F.2 (DD do usuário): abismo SEM isolamento de inimigos externos; baú vermelho no canto; velocidade efetiva de Lyra preservada (sem normalizar); alavanca segue proibida; um único peso futuro para canto e passagem; passagem futura sem recompensa material; inimigos próprios de N2+ pendentes de discussão. Política de XP/Ultimate do abismo: discutir depois (nenhuma regra nova criada).

## Dificuldade dos puzzles por fase — DD (usuário, 25/12/2026, 15H.1)
Pesos pretendidos de seleção, sujeitos a elegibilidade e certificação. Implementado só na F1 (15H.5, 26/12/2026); política central em `AdventurePuzzleFamilySelector`; demais fases futuras. Sem limite rígido inicial de puzzles do nível superior por fase. F3, F6 e F9 são os três confrontos com a bruxa.

| Fase | F1 | F2 | F3 | F4 | F5 | F6 | F7 | F8 | F9 |
|---|---|---|---|---|---|---|---|---|---|
| Pesos | 75% N1 / 25% N2 | 40% N1 / 60% N2 | 100% N2 | 75% N2 / 25% N3 | 40% N2 / 60% N3 | 100% N3 | 75% N3 / 25% N4 | 40% N3 / 60% N4 | 100% N4 |

**Níveis do Abismo — DD (usuário, 25/12/2026, 15H.2):** complexidade geométrica e, nos níveis superiores, pressão de inimigos internos. O nível pedido pelo planejador define a faixa admissível; as sobreposições são intencionais.

| Nível | Pontuação M+G | Inimigos internos | Geometria | Situação |
|---|---|---|---|---|
| N1 | 3–4 | nenhum | — | implementado, dirigido (15H.2) |
| N2 | 4–7 | nenhum | — | implementado, dirigido (15H.2) |
| N3 | 5–7 | um | padrões complexos obrigatórios | direção de design, não implementado |
| N4 | ≥6, sem teto além de gerador/certificador | dois | combinação de padrões complexos | direção de design, não implementado |

**Terceiro eixo — DD (usuário, 25/12/2026, 15H.2.2), em experimentação:** a dificuldade combina complexidade geométrica, largura da superfície segura e, nos níveis superiores, inimigos internos. Experimental: N1 32 px, N2 24 px (sobreposição intencional); larguras de ensaio 32/28/24/20; referência de queda nos pés da Lyra no Abismo da Aventura; escadinhas preservadas. Larguras finais só após validação humana; N3/N4 futuros.
- M (26/12/2026): larguras, queda pelos pés (15H.2.2) e acabamento das bordas (15H.2.3) validados. DD para a futura integração natural na F1: N1 M+G 3–4 e 32 px; N2 M+G 4–7 e 24 px; sem inimigos próprios e sem isolamento. Integração pendente.

M (usuário, 26/12/2026): largura variável validada em runtime (diferenciação satisfatória) e referência de queda pelos pés **aprovada**. Os valores finais de largura por nível não foram declarados.

## Perigos e próximas etapas — DD (usuário, 26/12/2026, 15H.4A)
- X dos Espinhos fora do sorteio natural da Aventura em todos os níveis (a geometria favorece o contorno; não restringir a entrada para preservá-lo). Permanece no Tradicional e no diagnóstico dirigido. Listras mantidas, sem o atalho.
- Atravessar perigo recebendo dano e usando a invulnerabilidade é permitido (gestão de recursos). Deve existir solução sem dano; não se exige que toda rota seja segura, só que não haja contorno que dispense o desafio. Dano, defesa, velocidades, invulnerabilidade, inimigos, recompensas e baús inalterados.
- **Cruz (26/12, decisão vigente):** geometria original (braços finos, qualquer dimensão, sem espinhos extras), recompensa obrigatoriamente na interseção. Só a cruz dispensa a inexistência de atalhos; a solução completa sem dano continua exigida. Alcance da espada e baús inalterados.
- **Soluções alternativas (26/12):** um caminho descoberto pelo jogador pode ser aceitável quando não compromete significativamente a proposta do puzzle. É decisão caso a caso: **não generalizar** a exceção da cruz para outros padrões ou famílias.
- Possibilidade futura, não implementar sem pedido: o losango (cruz + 4 diagonais) como padrão independente.
- **M (usuário, 26/12/2026): 15H.4B e 15H.4C validadas em runtime.**
- **15H.5 implementada (26/12/2026):** nível sorteado por vaga na F1, com o Abismo N1/N2 integrado (ver 02); validação manual pendente.
- DD (usuário, 26/12/2026), futuro, **não implementar agora**: os Labirintos poderão usar dimensões superiores às atuais, inclusive ocupando grande parte do mapa em níveis avançados.
- Sequência — DD (usuário, 26/12/2026; não iniciar sem pedido): após a validação da 15H.5, **15I** decoração procedural dos mapas e **15J** chefe da F1. A auditoria **15H.6 foi definitivamente dispensada** (verificações integradas feitas na 15H.5); a numeração passou ao prólogo (**15H.6A** protótipo visual, ver abaixo). Gelo e política de afinidade entre puzzles e temáticas de fase continuam adiados.
- P (técnica, não bloqueia): baixa certificação dos Disparadores de passagem em N2.

## Prólogo da Aventura — DD (usuário, 26/12/2026, 15H.6A)
- Lyra é originalmente uma princesa sem treinamento militar ou mágico; os poderes vêm do despertar de um antigo pingente, após o ataque das forças da Bruxa ao reino e o rapto de seu pai, o rei. Texto aprovado: 10 páginas (a 10ª é fala de Lyra).
- DD (usuário, 26/12/2026, 15H.6B): composição aprovada (ilustração 860×484 estática, janela inferior, moldura bronze de `hud.png`, Alegreya/Cinzel, retrato na fala) e sistema de mensagens + abertura implementados (ver 04). `bmAdventureIntro=0` desativa só o prólogo. A ilustração mostra Lyra já diante do castelo: páginas 1–8 são anteriores; sem efeitos na imagem.
- O prólogo atual é a **história original de Lyra**; narrativas variáveis seguem possíveis no futuro (o conteúdo fica separado do componente).
- Futuro, **não implementar sem pedido**: reutilizar as mensagens em diálogos com a Bruxa, apresentação de chefes, eventos e encerramentos.

## Refúgio, Aion e a estrutura da campanha — DD (usuário, 28/12/2026, 15K.3)
- Refúgio e Aion são independentes: o Refúgio pode existir em qualquer transição, para escolher a rota, mesmo sem Aion e sem seus serviços. Aion não é um comerciante presente ao fim de toda fase.
- Aparições fixas, sem sorteio: após F1; após um confronto com a Bruxa que não encerre a Partida; antes da última batalha. Um ato: após F1 e antes da batalha final de F3. Dois atos: após F1, após F3, antes da final de F6. Três atos: após F1, após F3, após F6, antes da final de F9.
- Temáticas fixas em F1, F3, F6 e F9; variáveis em F2, F4, F5, F7 e F8. As três temáticas da Bruxa são exclusivas e ficam fora do sorteio convencional. No sorteio, priorizar temáticas ainda não visitadas na mesma Partida.
- **Não implementado, não iniciar sem pedido**: progressão, temáticas, sorteio de destinos e confrontos futuros. Hoje só existe o Refúgio após F1, com Aion.
- Aion: sereno, observador, econômico, educado, às vezes irônico. Origem desconhecida: suas falas ambíguas **não são explicação canônica** (não afirmar que é imortal, controla o tempo, conhece o futuro, é onisciente, criou o Refúgio ou Lyra, liga-se à Bruxa ou sabe do pai de Lyra).
