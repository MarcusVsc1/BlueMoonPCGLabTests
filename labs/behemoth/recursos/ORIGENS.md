# Origem dos recursos (laboratório da 15L.3A, revistos na 15L.3A.1, na 15L.3B.1, na 15L.3B.2 e na 15L.3B.3)

Biblioteca: `Documents\Resources`; `Inside_A4.png` é do próprio jogo. Originais não alterados; nada dela foi gerado por IA nem baixado.

**Desde a 15L.3C** as imagens usadas no jogo estão em `assets/behemoth-*.png` (por exemplo `cenario.png` é `assets/behemoth-cenario.png`) e os sons escolhidos em `assets/*.ogg`; `Earth2` é `assets/behemoth-earth2.ogg`, porque `assets/earth2.ogg` é outro som. Aqui ficam só `queima-48.png` e os sons que não foram escolhidos. A lista usada pelo jogo está em `model/AdventureBehemothSounds.js`.

## Folhas do Behemoth
Cópias sem alteração de `characters\`, só com nome sem acento:
- `behemoth-fortaleza.png`: `$behemoth couraçado.png`
- `behemoth-cavernas.png`: `$behemoth caverna.png`
- `behemoth-ruinas.png`: `$behemoth rocha.png`
- `behemoth-santuario.png`: `$behemoth santuário.png`
- `behemoth-vulcao.png`: `$behemoth1 vulcão.png`
- `behemoth-neve.png`: `$behemoth gelo.png`

## `cenario.png`
Recortes de `tilesets\`: arquivo, x, y, largura, altura. `coluna`, `coluna2`, `colunata` e `colunata2` levam o tampo da linha 6 de `Dungeon_C`; `caco_marmore` é `caco_cinza` clareado; `cristal_grande` é `cristal` com o matiz girado de azul para violeta; a planta carnívora era `cipo` com `flor` por cima até a 15L.3B.2; `chao_vulcao` é o miolo do piso 2 × 2, deslocado meia casa.
- mat_fortaleza: Inside_A4.png 480,0,96,240
- mat_cavernas: Dungeon_A4.png 192,0,96,240
- mat_ruinas: Dungeon_A4.png 192,240,96,240
- mat_santuario: Inside_A4.png 384,480,96,240
- mat_vulcao: Dungeon_A4.png 576,480,96,240
- mat_neve: Dungeon_A4.png 288,0,96,240
- chao_fortaleza: Inside_A4.png 24,72,48,48
- chao_cavernas: Dungeon_A5.png 48,528,48,48
- chao_cavernas2: Dungeon_A5.png 48,96,48,48
- chao_ruinas: Dungeon_A5.png 288,192,48,48
- chao_ruinas2: Dungeon_A5.png 288,576,48,48
- chao_santuario: Dungeon_A5.png 144,192,48,48
- chao_santuario2: Dungeon_A5.png 144,576,48,48
- chao_vulcao: caverna B.png 551,179,48,48
- chao_neve: Dungeon_A5.png 192,192,48,48
- chao_neve2: Dungeon_A5.png 192,576,48,48
- pilastra: Dungeon_B.png 0,480,48,96
- pilastra2: Dungeon_B.png 96,480,48,96
- estatua: Dungeon_B.png 384,336,48,96
- anjo: Dungeon_B.png 480,336,48,96
- anjo2: Dungeon_B.png 432,336,48,96
- estalagmite: Dungeon_B.png 48,384,48,94
- estalagmite2: Dungeon_B.png 0,384,48,94
- cristal: Dungeon_B.png 240,384,48,94
- cristalao: caverna B.png 288,528,96,94
- coluna: Dungeon_C.png 96,145,48,139
- coluna2: Dungeon_C.png 0,145,48,132
- entalhado: Dungeon_B.png 288,480,48,96
- musgo: Dungeon_B.png 144,480,48,96
- entalhado2: Dungeon_B.png 288,576,48,48
- colunata: Dungeon_C.png 0,1,48,134
- colunata2: Dungeon_C.png 48,1,48,132
- deusa: Dungeon_B.png 576,336,48,92
- magma: Dungeon_B.png 96,384,48,94
- magma2: lava B.png 624,240,48,143
- vulcanico: lava B.png 480,336,48,92
- rochalava: caverna B.png 624,396,96,84
- gelo: Dungeon_B.png 144,384,48,93
- pilargelo: Dungeon_B.png 192,480,48,96
- gelo2: PandaMaru_MV_IceCave_B.png 48,0,48,142
- gelo3: PandaMaru_MV_IceCave_B.png 96,48,48,93
- rochaneve: PandaMaru_MV_IceCave_B.png 0,96,48,45
- rochaneve2: PandaMaru_MV_IceCave_B.png 0,144,48,93
- gelo_piso: Dungeon_A5.png 96,288,48,48
- gelo_piso2: Dungeon_A5.png 144,96,48,48
- lava_quente: Dungeon_A5.png 96,528,48,48
- lava_fria: Dungeon_A5.png 96,96,48,48
- fissura: Dungeon_B.png 576,144,48,96
- cristal_vivo: Dungeon_B.png 240,336,48,47
- cristal_grande: Dungeon_B.png 240,384,48,94
- raiz: Dungeon_B.png 432,144,48,96
- cipo: Dungeon_B.png 48,0,48,48
- cipo_seco: Dungeon_B.png 48,48,48,48
- galho: Outside_B.png 432,288,48,45
- flor: Outside_B.png 480,288,48,43
- samambaia: Outside_B.png 672,288,48,45
- toca: Dungeon_B.png 336,96,48,46
- caco_terra: Dungeon_B.png 0,288,48,48
- caco_cinza: Dungeon_B.png 48,288,48,48
- caco_lava: Dungeon_B.png 96,288,48,48
- caco_gelo: Dungeon_B.png 144,288,48,48
- caco_cristal: Dungeon_B.png 240,288,48,48
- caco_musgo: Dungeon_B.png 192,288,48,48
- caco_vulcao: lava B.png 720,240,48,48
- caco_marmore: Dungeon_B.png 48,288,48,48

## `efeitos.png`
`animations\Earth2.png` (quadros 0 a 6, poeira) e `Howl.png` (6 a 9, linhas do rugido), reduzidos de 192 a 96 px e sem cor.

## `tematicos.png` (15L.3B.1; `luz` e `centelha` na 15L.3B.2)
Quadros de `animations\`, de 192 para 96 px, uma linha por assunto:
- gelo: Ice1 13, Ice1 14, HitIce 0, HitIce 1, HitIce 2, HitIce 3, HitIce 4, Ice2 20, Ice2 21, Ice3 5, Ice3 7
- fumaca: Ice3 0, Ice3 1, Ice3 2, Ice3 3, Ice3 4
- geiser: Fire1 0, Fire1 1, Fire1 2, Fire1 3, Fire1 4, Fire1 5, Fire1 6, Fire1 7
- explosao: Explosion1 0, Explosion1 1, Explosion1 2, Explosion1 3, Explosion1 4, Explosion1 5, Explosion1 6, Explosion1 7, Explosion1 8, Explosion1 9, Explosion1 10, Explosion1 11
- queda: Meteor 14, Meteor 15, Meteor 16, Meteor 17, Meteor 18, Meteor 19, Meteor 20
- rocha: Earth1 8, Earth1 9, Earth1 10, Earth1 11, Earth1 12, Earth1 13, Earth1 14, Earth1 15, Earth1 16, Fire2 0, Fire2 1
- luz: Light1 0, Light1 2, Light1 6, Light1 9, Light1 11, Light1 14, Light1 17, Light1 20, Light1 23, Light1 25, Light1 27, Holy5 17
- centelha: tktk_Light_10 6, tktk_Light_10 7, tktk_Light_10 8, tktk_Light_10 9, tktk_Light_10 12, tktk_Light_10 13, tktk_Light_10 14, tktk_Light_10 16, tktk_Light_10 18

## `ancestral-32.png`, `ancestral-48.png`, `queima-32.png` e `queima-48.png` (15L.3B.3)
Cópias sem alteração, só com o nome sem maiúsculas nem versão, de `Ancestral-32-v3.png`, `Ancestral-48-v3.png`, `Queima-32-v3.png` e `Queima-48-v3.png`, entregues pelo usuário com o documento da etapa (`BlueMoon-comparacoes\15L.3B.3`). Não vêm da biblioteca; autoria, licença e modo de criação não foram informados. As prévias WebP não foram importadas. Protótipo, sujeito a avaliação. Uso: 32 px nas muralhas e na queima (o segmento da regra tem 32 px), 48 px nas plantas (perto do tamanho que tinham). Nada é ampliado nem reduzido. Substituem os cipós, galhos, samambaia e flor de `cenario.png` nesses desenhos; `raiz` continua nas Raízes Aprisionadoras.

## `audio\`
Cópias sem alteração de `audio\`: Ice1, Ice3, Ice5, Wind7, Wind3, Launch, Fire2, Fire3, Liquid, Splash, Gun1, Gun2, Parry, Horn, Up3, Crossbow, Earth1, Earth2, Earth3, Earth4, Earth5, Collapse1, Collapse3, Collapse4, Break, Crash, Ice2, Ice4, Monster1, Monster2, Monster4, Monster5, Growl, Push, Sand, Damage3, Wind2, Wind6, Down1, Down2, Jump2, Fall, Explosion1, Explosion2, Hammer, Run, Dive, Blow1, Thunder8, Fire1, Raise1, Starlight, Bell3, Flash1, Flash2, Magic3, Reflection, Key, Twine, Paralyze1, Monster3, Blow3, Damage4, Heal2, Recovery, Bell2, Saint1, Saint3, Saint4, Saint5, Magic2, Wind5, Teleport. Escolhidos por duração, volume e peso nos graves; **ouvidos e aprovados pelo jogador** depois da 15L.3B.2.
