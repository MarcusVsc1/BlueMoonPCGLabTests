# Blue Moon — instruções compartilhadas para agentes

Projeto JavaScript de Action Roguelike para navegador. Repositório: https://github.com/MarcusVsc1/BlueMoonPCGLabTests. Diretório Windows: `C:\Users\Marcus\Documents\BlueMoonPCGLabTests`.

## Antes de trabalhar
1. Leia `memory/00-estado-atual.md` e os documentos temáticos pertinentes.
2. Confira `git status --short`, `git log -1` e o diff local. Não suponha que main remoto contém as últimas correções locais.
3. Preserve alterações existentes. Não faça commit, push, reset destrutivo ou alteração remota sem autorização explícita.
4. Trabalhe apenas no escopo solicitado. Não reabra decisões validadas sem evidência de regressão.
5. Preserve o modo Tradicional e os contratos nativos de combate, colisão, puzzles e inventário.

## Engenharia e entrega
- Seed + versão + configuração determinam o plano. Preserve determinismo, certificados, equivalência sync/Worker e publicação atômica.
- Teste casos dirigidos, regressões pertinentes e runtime real. Não confunda testes headless com validação humana. Não use fixtures como prova de distribuição natural.
- Edge e LibreWolf são os navegadores-alvo; HTTP de mesma origem para Worker. Alvo 576×384, 60 FPS.
- Relatórios fora da pasta do jogo, preferencialmente junto dos instaladores. Registre comandos, resultados, limitações, seeds e URLs reproduzíveis.
- Quando solicitado patch, preferir ZIP completo com arquivos e instalador Windows simples, sem dependência de Node para instalação. Não sobrescrever trabalho local sem verificar.
- Sprites: preferir processamento convencional para redimensionar, transparência e ancoragem; validar movimento no RPG Maker MV antes de incorporar.
- Comunicação em português; interface usa “Partida”, não “Run”.

## Memória
Atualize os documentos pertinentes ao concluir trabalho autorizado. Registre data, evidência, escopo e status. Não promova proposta a decisão nem teste automatizado a aprovação manual. Em conflito, a decisão explícita mais recente prevalece para design; código local e testes determinam implementação. Consulte `memory/08-fontes.md`.

## Roteamento e prevenção de retrabalho
- Leia `memory/09-fluxo-agente.md` antes de implementar. Consulte `memory/10-contratos-regressao.md` para alterações de runtime, geração e recompensas.
- Use o índice de 00 para abrir somente os documentos relevantes. Não releia todos os relatórios a cada turno.
- Antes de editar, identifique a regra vigente, o ponto de autoridade no código e o teste que distingue causa de sintoma. Se houver conflito de design não resolvido, pergunte antes de alterar.
- Não avance de marco, faça refatoração ampla ou mude regras de gameplay para fazer testes passarem sem autorização. Ao concluir, use o protocolo de 11 para registrar apenas mudanças confirmadas.
