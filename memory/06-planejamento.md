# Planejamento — não é autorização de implementação

## Próximo ciclo
14F.4B está implementada localmente para recompensas funcionais (ver 03 e 07). A distribuição natural de poções, corações e habilidades, com pesos, metas e tetos, segue fora deste escopo. Preservar âncoras, contratos por família, determinismo, histórico, revisitas, ausência de bypass e equivalência Worker/sync. Não antecipar balanceamento proporcional dos tesouros/mímico.

## Ordem do comércio e fechamento da F1 — DD (usuário, 28/12/2026)
15K.4A auditoria econômica (feita, ver 04); 15K.4A.2 elites naturais (validada); 15K.4A.2.1 elenco definitivo da F1 (validada); 15K.4A.3 auditoria econômica atualizada (feita, ver 04); 15K.4B preços e política comercial (aprovada, ver 04); 15K.5 Loja de Aion (feita; 15K.5.1 validada); 15K.6 aprimoramento de equipamentos (validado; 15K.6.1, direção da interação com Aion, com validação manual pendente, ver 04); 15K.7 balanceamento integrado; 15K.8 validação integral da F1; 15K.9 destinos e transição entre fases. Cada etapa depende de autorização.

## Frentes posteriores registradas
- Identidade das fases (16), tilesets/ambientação (16B), puzzles temáticos. Aumentar gradualmente número de mapas entre fases. Chefes intermediários, NPCs e economia; sprites caminhantes estilo MV, gratuitos e não derivados de jogos existentes, verificar licença. Candidatos etanara: Lamia, Abominação, Kraken e outros; não são seleção final.
- EXP: mapa toroidal com câmera centrada e continuidade visual, possível chefe; não implementar no ciclo de puzzles.
- EXP: narrativa simbólica + LLM, fragmentos autorais por vitórias, 2–3 formas da Bruxa, conclusão canônica e pós-jogo. Sem quantidade definida de vitórias ou fases. Puzzles narrativos opcionais com solução formal e pistas controladas; IA não altera proposições nem recompensa. Fallback autoral, latência e custo a estudar.
- EXP: laboratório offline de economia/builds; perfis direto, explorador, combatente, cauteloso, especialista em puzzles, otimizador e aleatório. Métricas de vitória, tempo, recursos, diversidade, dominância e softlocks; seeds inéditas e validação humana.

## Referências de pesquisa (históricas, não revalidadas)
PCGLab/PCGLab3D: reaproveitar conceitos, verificar GPLv3/MIT antes de copiar. Não migrar para Godot. Venco/Lanzi: dependências em grafos; Sturgeon-MKIV: restrições e sequência de solução; GEEvo: economia offline (cuidado com falhas de implementação relatadas); Pfau 2025: balanceamento multidimensional; Rinaldi/Chiru 2026: macro/microrritmo. SPHINX 2, Structured Knowledge Trees, Slice of Life, Procedurally Puzzling, Engagement or Distraction?: pesquisa narrativa. MAP-Elites/WFC são hipóteses, não requisitos. Ver design consolidado v2 para detalhes e limitações.
