# Balthor, o Dragão Dorminhoco

Terceiro chefe da F1, **integrado ao Modo Aventura na 15L.2C (30/12/2026)**; ataques revistos na 15L.2C.1, **aprovados em runtime pelo usuário em 30/12**. Marcas: **DD** decisão do usuário; **EXP** proposta do laboratório; **P** pendente.

Sequência **15L nova** (30/12/2026): 15L.2A laboratório visual (**aprovada em geral pelo usuário em 30/12**); 15L.2B laboratório de combate **completo**, com Bocejo e segunda fase (**avaliada pelo usuário**: visual e estrutura bem recebidos, ritmo acelerado demais); 15L.2B.1 revisão do ritmo (**validada em runtime e aprovada pelo usuário em 30/12**: ritmo, mecânicas, visual e parâmetros); 15L.2C integração definitiva (**avaliada manualmente pelo usuário**, que pediu melhorias nos ataques); 15L.2C.1 revisão dos ataques (**aprovada em runtime pelo usuário em 30/12**). *Atenção ao nome:* a "15L.1" de 28/12 é outra coisa (aviso das Presas do Vesper); a de 30/12 é o início da expansão de conteúdo.

> **Vigente: "Ataques vigentes — 15L.2C.1"; no que ela não trata, "Decisões da 15L.2B.1".** Colapso, descarga residual, bumerangues, danos de rajada e Colapso e preparação do Bocejo descritos em qualquer outra seção são **históricos**.

## Ataques vigentes — 15L.2C.1 (30/12/2026)
**DD (usuário, 30/12) — aprovado:**
- **Danos:** contato 20, **rajada 32**, **Colapso 35**, residual 18, bumerangue 20, conexão 18, Bocejo 40. Vida, Defesa, janela, 40% e cadência das torres não mudaram.
- **Bumerangues abrem o ciclo**, antes de qualquer torre, e só ali: nenhum no 1.º ciclo da batalha; **três** do 2.º em diante; **cinco** depois do Bocejo. 250 px/s, todos juntos, três ricochetes. As torres ficam inativas; quando o último sai de fato, 2,5 s de descanso e a primeira energização. Toda sequência nova de quatro torres é um ciclo novo (após janela, Colapso, residual ou Bocejo); a virada conta um só.
- **Rajada:** amplitude +30% (10 → **13 px**). Desenho, faixa avisada e dano usam a mesma curva: ferem as **duas linhas**, não o vão entre elas.
- **Colapso novo**, executado por Balthor, só com nenhuma torre dissipada depois da quarta rajada e do descanso. **Irreversível.** Transferência 1,5 s (choques inofensivos dos cristais até ele); torres **descarregadas** (cristal inteiro e apagado, sem contato, sem corte; não é "dissipada"); antecipação 1 s (quatro linhas a N, S, L, O e o sentido); quatro feixes a 90° um do outro, do centro de Balthor às paredes, por cima de tudo; giram, freiam, param, voltam; 2 s e ciclo novo. Não recupera vida, não abre a pirâmide, não vira residual.
- **Residual (5 s):** atira **cada torre que resta**, do cristal, uma vez por segundo, escalonadas; Balthor não atira. O tiro (150 px/s, reto) passa por pirâmide, torres e por Lyra, a fere no máximo uma vez por passagem e só some na parede externa. Dissipar uma torre cala só ela; os tiros lançados seguem. As quatro: abre na hora e limpa tudo.
- **Bocejo:** preparação **4 s** (era 5,5), corrente nos 2,4 s finais, sopro 2 s.

**EXP — em avaliação manual (painel do laboratório):** amplitude do Colapso 90°, 2,5 s por movimento, pausa 0,4 s, peso da curva 2; antecipação e transferência; intervalo de 1 s da residual; clarão de 0,3 s antes do tiro.

**CA:** no fim dos 5 s sem as quatro dissipadas, a limpeza de transição também apaga os tiros residuais no ar (interpretação: o pedido manteve a limpeza das transições). Na transferência a torre ainda fere por contato, até descarregar.
- **Esquiva do Colapso** a 135 px/s, só quatro direções, reação de 0,3 s: há saída de 93% do piso se Lyra só reage à antecipação; de 100% se já se posiciona na transferência. Com 12 px de folga cai para ~88%; 75° ~94%, 60° ~99%, 90° em 3 s ~93%, em 4 s ~98%. Feita de verdade no motor, nos dois sentidos, sem dano e sem invulnerabilidade, por roteiro; atraso de 0,05 s já bastou para ser atingida.
- Salvas a 250 px/s, do lançamento ao último sair: três 5,2 a 9,7 s (mediana 7,2); cinco 6,0 a 9,7 (7,5), conforme onde Lyra está; um que a acerta some antes. No motor, com Lyra parada a oeste e um acerto: 7,0 s nos dois casos. Esquiva: 5 de 88 posições sem saída encontrada, com três e com cinco (3 de 88 a 190 px/s, com três); conta conservadora, quatro direções, reação 0,25 s depois do lançamento, sem usar o 0,7 s de preparo.
- Bocejo: a pé, de todo o piso se chega a um abrigo em até 2,5 s, dos 4 s.
- Material em `BlueMoon-comparacoes\15L.2C.1`. **M (usuário, 30/12): aprovada em runtime.** **P, separada:** música própria de Balthor (hoje a de Talos, provisória).

## Integração definitiva — 15L.2C (30/12/2026)
**DD (usuário, 30/12):**
- **Personalidade:** nem vilão nem guardião: só quer dormir. Acorda com o estrondo do portão, luta para voltar à soneca e, derrotado, **não morre**: conversa, deixa Lyra passar e dorme outra vez.
- **Diálogos literais** em `AdventureBossDialogues`: inicial (9 falas), antes do Bocejo (3), final (7, com pausa curta antes do último "..."). O do Bocejo só vem com Lyra no chão e a escorregada terminada; ali nada ataca e a preparação do Bocejo só começa depois.
- **Valores da 15L.2C** *(rajada e Colapso substituídos na 15L.2C.1)*: vida 1500, Defesa 20, janela 10 s; contato 20, rajada 26, Colapso 28, residual 18, bumerangue 20, conexão 18, Bocejo 40.
- **Transição:** piso de 40% (600) só na primeira fase; o número flutuante mostra o dano que valeu (617 → 600 = 17); Bocejo uma vez.
- **Depois da derrota:** nenhum perigo; golpes nele só fazem uma bolha de sono a mais. Um só baú azul, no chão ao pé da pirâmide; recompensas iguais às dos outros chefes.
- Arena nas quatro temáticas; pesos iguais; `bmBoss=arena&bmBossId=balthor` continua valendo.

**CA:** estilo `throne` do `BossFighter`; arquitetura em 05, contrato em 10. Seeds da F1 (1 a 24) **antes do Behemoth; vigentes em 14**: Balthor 3, 5, 9, 15, 19, 22, 24; Talos 2, 4, 6, 10, 14, 23; Vesper as outras. Fora da Fortaleza só ele tem arena. Jogador automático no jogo real: física 136 s (4 aberturas), mágica 169 e 182 s (5). Material em `BlueMoon-comparacoes\15L.2C`.
- **Perfil mágico corrigido:** o das 15L.2B e 15L.2B.1 pedia pontos em Mana, que não os aceita, e parava ali: a maga lutou com 1 ponto em Ataque mágico e 8 sem gastar. Os tempos mágicos daquelas etapas são dessa Lyra mais fraca. Agora 6 em Ataque mágico e 3 em HP (`AdventureBossDiagnostics.builds`); nenhum valor do chefe mudou.
- **Origem dos recortes:** `labs/balthor-arena/recursos/ORIGENS.md`; `assets/balthor-arena.png` é o mesmo atlas só com os recortes usados. Sons e origem em `15L.2C\LEIA-ME.md`. Retrato: recorte já existente de `bossportrait.png`.
- **P:** validação manual; sons não ouvidos; música provisória (a de Talos); pose própria de sono/Bocejo; escalonamento por fase.

## Conceito aprovado — DD (usuário, 30/12/2026), implementado na 15L.2C *(Colapso, residual e bumerangues: ver 15L.2C.1)*
- **Identidade:** grande dragão que dorme no topo de uma pequena pirâmide no centro da arena; estacionário, fica no topo a luta inteira. Poder, peso, sonolência, irritação por ter sido acordado, domínio da eletricidade da arena; preguiça aparente contra ataques perigosos. Sprite: dragão verde da primeira linha de `$BigMonster2.png`, preservando a arte. Não trocar por outro monstro sem aprovação.
- **Pirâmide** é uma plataforma elevada de patamares com escadaria frontal, não necessariamente egípcia. A arena é modular e serve às quatro temáticas: a **estrutura funcional** (geometria, torres, escadaria, portão, circulação) é separada do **acabamento**; trocar a temática não reconstrói a lógica.
- **Início:** Lyra entra, o portão se fecha, o barulho acorda Balthor, a luta começa.
- **Protegida**, a pirâmide impede o acesso e Balthor é imune a todo dano, de qualquer origem. **Liberada**, a vulnerabilidade depende da altura de Lyra: é preciso subir; ataque do nível inferior não vale.
- **Ciclo:** quatro torres inativas; Balthor energiza uma por vez, sem repetir no ciclo (~1 s cada). Torre energizada: dano de contato; ~~pode voltar a disparar~~ *(substituído: uma rajada por ciclo)*; só a **espada de Lyra** a dissipa, também durante a própria rajada, que para na hora. Dissipada fica assim até o ciclo acabar.
- **Rajada helicoidal:** duas linhas entrelaçadas na direção de Lyra (mira: ver decisões da 15L.2B); visíveis e perigosas por 2 s; tela levemente tremida na emissão.
- **Quarta energização:** nenhuma dissipada → ~~Colapso elétrico no lugar da quarta rajada~~ *(substituído: a quarta atira, descansa e só então vem o Colapso)*; 1 a 3 dissipadas → depois da quarta rajada, Descarga residual de 5 s; todas dissipadas → a pirâmide abre na hora.
- **Descarga residual (5 s)** *(substituída na 15L.2C.1)*: última chance; projéteis retos, direção fixa, sem perseguição, mais lentos que a rajada, sem tremor, ~~1 por segundo por torre~~ *(substituído: um por segundo, de Balthor)*, somem na parede. Dissipar o resto abre a pirâmide; senão as quatro voltam a inativas (também as dissipadas) e começa novo ciclo.
- **Colapso elétrico** *(substituído por inteiro na 15L.2C.1)*: preparação de 1,5 s; dissipar qualquer torre nela cancela e inicia a Descarga residual. Na execução, dois feixes giratórios por torre; dissipar elimina os dois dela; todas dissipadas abre na hora; senão, tudo inativo e novo ciclo. Precisa deixar esquiva real, sem explosão na arena inteira. Suspende as conexões da segunda fase.
- **Projéteis giratórios:** giram no próprio eixo, andam em reta, ricocheteiam três vezes nas paredes e saem da arena. *(Quando: ver 15L.2C.1.)*
- **Janela de vulnerabilidade:** encerra ataques das torres, remove conexões, libera a escadaria, Lyra sobe. No fim: imunidade volta, escadaria vira escorrega, Lyra volta à base se estiver na estrutura, torres restauradas, novo ciclo.
- **Escorrega:** pose de dano e som de queda em abismo já existentes; sem dano, sem invulnerabilidade, sem queda real, sem Reflexos. O tempo da Ultimate continua correndo e os disparos automáticos ficam suspensos até Lyra ter o controle (regra completa em 04).
- **Segunda fase:** ~~com 30% da vida restante~~ *(substituído: 40%)*, Grande Bocejo; depois, torre energizada também liga choques às outras não dissipadas. A ligação não energiza, não se repete entre o mesmo par, e a rajada helicoidal continua.

## Decisões da 15L.2B — DD (usuário, 30/12/2026)
- **Visual:** composição A, quatro torres nas diagonais, três patamares, material B, Balthor de 120 px, pálpebras recoloridas no sono, torre B, eletricidade azul e branca, entrada ao sul, portão ao norte, área visível real.
- **Oclusão:** Balthor nunca fica transparente; Lyra encoberta por ele aparece só como contorno discreto. Torre ou pilar alto fica transparente (mínimo ~40%) só quando o desenho atual cobre Lyra de verdade; escombros e enfeites baixos, nunca. Colisão, área de golpe, oclusão e abrigo do Bocejo são coisas separadas.
- **Torres:** só a espada dissipa. Magia (comum, carregada, explosão, Convergência, Erupção) nunca dissipa, energiza nem altera o ciclo: pequeno efeito e som de recusa. Energizada fere por contato, mas a espada básica alcança de distância segura.
- **Rajada:** 1 s de preparação; mira segue Lyra até 0,5 s e fixa; de 0,5 a 1 s a trajetória fica visível; sai exatamente ali e dura 2 s. *(A repetição foi eliminada na 15L.2B.1.)*
- **Colapso (ponto de partida)** *(substituído na 15L.2C.1)*: exige as quatro energizadas ao mesmo tempo; preparação 1,5 s; dois feixes opostos de 88 px por torre; 90° em 4 s, pausa de 0,4 s, volta em 4 s (8,4 s); todas no mesmo sentido; exclusivo.
- **Vulnerável** só com a pirâmide aberta **e** ataque iniciado no patamar superior; vale a altura de quando o ataque nasce. No fim da janela a imunidade volta também para tiros no ar. Faltando 2 s ele começa a despertar; faltando 1 s a escada treme. Sem contador numérico.
- **Escorregamento:** ver acima e em 04; quem está no chão não é levado.
- **Grande Bocejo:** ~~aos 30%~~ *(substituído: 40%)*, uma vez; Lyra precisa estar no chão e com controle antes da antecipação; os quatro abrigos atrás das torres valem, seja qual for o estado delas; corrente inofensiva antes mostra os abrigos.
- **HUD:** só a barra do chefe; sem progresso de torres nem texto permanente.

## Decisões da 15L.2B.1 — DD (usuário, 30/12/2026) — ritmo vigente das torres
- **Sequência única do chefe**, sem temporizadores independentes nem ataques sobrepostos. Por torre: 1 s de energização **e** preparação (mira até 0,5 s, depois fixa), 2 s de rajada, 2,5 s de descanso contado do fim efetivo da rajada (5,5 s). Ordem das quatro sorteada por ciclo pela seed; cada torre é escolhida e atira **uma vez por ciclo**, mesmo que siga energizada (contato, dissipação e conexões continuam).
- Cortar a torre que atira encerra a rajada e começa o descanso na hora; cortar outra não muda a rajada nem o descanso.
- **A quarta torre atira normalmente.** Depois do descanso dela: nenhuma dissipada → Colapso; 1 a 3 → descarga residual; quatro dissipadas, em qualquer momento → a pirâmide abre na hora.
- **Descarga residual** *(substituída na 15L.2C.1)*: 5 s; um tiro por segundo, de Balthor, seja qual for o número de torres.
- **Falha** (residual sem as quatro, ou fim do Colapso): ataques param, 2 s de reinício com indicação discreta, quatro torres novas, nova ordem. Colapso falho não gera residual.
- **Vida 1500** (aprovada em 30/12), Defesa 20, janela 10 s, danos mantidos. Meta: ~4 aberturas com construção comum do fim da F1, 2 antes e 2 depois do Bocejo; sem limite de dano por abertura, sem ajuste adaptativo.
- **Transição obrigatória aos 40% da vida máxima:** na primeira fase nenhum dano passa dali; o excedente se perde, a janela acaba na hora, Lyra desce e só com ela no chão e no controle vem o Bocejo, uma vez por batalha. Depois, sem limite mínimo: derrota normal.
- **Bumerangues só na segunda fase** *(substituído na 15L.2C.1)*: uma salva de três por ciclo, depois da segunda rajada e do descanso; a sequência espera os três saírem de fato (existência dos projéteis, não tempo estimado) e então descansa 2,5 s. Nada concorre com a salva.
- **Conexões pulsadas** (1 s de aviso, 2,5 s ativas, 1,5 s de descanso), só na segunda fase; suspensas em bumerangues, Colapso, Bocejo, vulnerabilidade e reinício; ao voltar, aviso inteiro.
- Segunda fase com a **mesma cadência** da primeira. Balthor vulnerável não fere por contato. **Ruptura alongar a janela (~13 s) está aprovado.** Nenhuma Ultimate foi enfraquecida; na segunda fase a Convergência pode derrotá-lo. Torre dissipada: coluna de pé (provisório).

## Laboratório de combate — 15L.2B.1 (30/12/2026) — validado e aprovado pelo usuário
Mesma página; material em `BlueMoon-comparacoes\15L.2B.1`. As medidas mágicas usam a Lyra errada (ver 15L.2C).
- **Medido** (jogador automático, sem Ultimate, dois sorteios por construção): física 144 e 171 s, 2+2 e 3+2 aberturas (antes+depois do Bocejo), ~440 a 580 de dano por janela inteira; mágica 176 a 208 s, 3+2 ou 3+3, ~280 a 390. Algumas aberturas só existiram por 17 a 42 pontos de vida. Convergência mágica com a vida cheia: 1500 → 600 em 3,4 s, para ali.
- **Espera dos bumerangues:** ~7,8 s nas batalhas (6,4 s quando um acerta Lyra e some: 5 de 8 salvas do jogador automático); pela geometria, 6,9 a 12,8 s (mediana 9,6), conforme onde Lyra está.
- Consequência da sequência: parada ao lado da torre, Lyra a corta assim que ela atira (durante a energização a espada ainda não vale). Quem corta todas abre a pirâmide em ~20 s, sem residual nem Colapso.

## Laboratório de combate — 15L.2B (30/12/2026) — histórico: valores e ritmo substituídos pela 15L.2B.1
`http://127.0.0.1:8775/balthor-combate-lab.html`; material em `BlueMoon-comparacoes\15L.2B` (LEIA-ME, 9 pranchas, 6 vídeos). CA headless em Edge e LibreWolf; ninguém jogou nem ouviu ainda. **Valores provisórios, nenhum aprovado:** (da época) vida 1000, Defesa 20, dano bruto 18 a 28 (Bocejo 40), janela 10 s, 2,4 s entre energizações, 3,2 s até repetir a rajada, giratórios 3 a cada 9 s (190 px/s), conexões 1 s de aviso + 2,5 s ativas + 1,5 s de descanso, Bocejo 5,5 + 2 s.
- **Medido** (jogador automático, velocidade básica, sem invulnerabilidade): vitória em cerca de 90 s com a Lyra física do fim da F1 e 144 s com a mágica. Dano possível numa janela inteira de 10 s (física / mágica): ~550 / ~380; Erupção ~780 / ~550; Ruptura ~785 / ~490 (a janela vira 13,2 s); **Convergência ~1630 / ~2380**: leva Balthor de 100% a 30% em 4 a 5 s, quando o Bocejo encerra a janela; se o Bocejo esperasse a janela acabar, a Lyra mágica o derrotaria na primeira.
- Colapso: dá para dissipar as quatro em 7 a 8 s sem se ferir, no limite (3 de 10 tentativas; em outras 3, dois golpes). Descarga residual, na velocidade básica: uma torre sempre; duas vizinhas 12 de 15; em diagonal 1 de 5; três 1 de 15; quatro 0 de 5.
- "Bolas de fogo não acertavam Balthor" na 15L.2A: lá ele era só desenho com caixa para a espada, não um inimigo; não era defeito da magia.
- Conexões contínuas entre quatro torres fecham Lyra ao sul da pirâmide: por isso pulsam (contínuas são opção do painel).
- **P (usuário):** vida 1500 e danos; espera dos bumerangues; aparência definitiva da torre dissipada e de Balthor exausto; sons; recompensas; escalonamento por fase.

## Laboratório visual — 15L.2A (30/12/2026) — aprovado em geral; medidas históricas
`http://127.0.0.1:8775/balthor-arena-lab.html`; código em `labs/balthor-arena/`; material em `BlueMoon-comparacoes\15L.2A` (LEIA-ME, 6 pranchas, 4 vídeos). CA headless em Edge e LibreWolf. O decidido está acima.
- Recomendação: distribuição A, três patamares, material da temática, dragão de 120 px (natural), torre B, azul elétrico e branco.
- Medidas: sala de 21 × 12 casas em mapa de 27 × 17; topo 192 × 80 px; escadaria de 96 px; entrada ao sul, portão ao norte. Livre entre torre e pirâmide / torre e parede: A 57/89 px, B 115/31, C 21/125. Corredor de trás: 120 px com dois patamares, 72 com três.
- Área real do mundo na tela: 860 × 488 px abaixo da HUD, não 576 × 384.
- Espada real alcança as quatro torres pelos quatro lados com Lyra alinhada; de lado e abaixo da base falha (área de golpe provisória de 32 × 40 px terminando na base): decidir a tolerância na 15L.2B; Balthor só do topo, até cerca de 32 px à frente da caixa.
- A arte só tem uma pose, de pé e de olhos abertos: sono e Bocejo são improvisos (pálpebras recoloridas, opcionais).
