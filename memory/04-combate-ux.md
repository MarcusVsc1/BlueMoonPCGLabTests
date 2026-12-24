# Combate, progressão, interface e áudio

## Decisões
- Aventura sem dash; Defesa apenas física. Atributos HP, Mana, Ataque, Destreza, Velocidade, Defesa; variância de dano ±15%. Equipamentos Tronco, Botas, Bracelete, Espada.
- Habilidades: oferta de três, níveis 1–3, aquisição e evolução pelo seletor existente. O grafo de proximidade e o balanceamento de afinidades ficam para etapa futura. XP por inimigos e puzzles de raciocínio. Evitar escolhas simultâneas excessivas. Distribuição em puzzles: ver 03.
- Ultimate desbloqueado após primeira partida; escolha de 1 entre 3 no início; carga por inimigos (exceto summons) e puzzles, não por tempo. Barra vertical à esquerda do portrait transparente. Não resetar entre mapas da mesma fase; encerrar e esvaziar ao finalizar fase se habilidade baseada na barra estiver ativa. Sem contador redundante.
- VM: inimigos não ocupam mesma posição de Lyra; distância mínima baseada em hitbox/hurtbox nos dois modos.
- Elites: Caveira, Necromante, Escudeiro, Ogro, Diabinho; política 2× HP do comum. Necromante reanima caveiras do encontro; summons sem XP/drop; caveiras caem como cadáver; redução de dano com duas caveiras aumentada (VM). Caveiras cadáver usam bones.wav; ajuste de tempo de reanimação +1,5 s solicitado, confirmar valor atual. P: escudeiro imunidade mágica/reflexão futura; diabinho não parar após investida e verificar bug parado sem dano. Fogo-fátuo retirado.

## UX
- Inventário persistente, bota fixa, roleta de consumíveis, personagem/equipamentos separados, ícones transparentes, feedback verde, limpar ao sair. Mapa mostra visitados e ligação chefe se descoberta. H: item mapa a partir de 16 salas; bug ligação 5→6 corrigido.
- Teclado T/Y roleta; joystick PS L1/R1 itens, triângulo mapa, X confirmar/espada, O cancelar. Conferir remapeamento físico. Game over: reiniciar mesma seed ou voltar. “Concluído” → “Teleporte”.
- Menu cursor.ogg/decision.ogg; BGM reduzido; game over pausa BGM e toca música própria com transição suave. Ultimate time.ogg. Erupção segunda animação validada.
- H: migração Web Audio API e conversão MP3→OGG com metadados de loop solicitadas e atualização relatada; tema2.ogg removido. Conferir arquivos e pontos de loop antes de editar.
