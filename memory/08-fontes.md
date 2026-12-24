# Fontes e manutenção

Data de consolidação: 22/12/2026. Memória sintetizada, não transcrição integral de todos os chats.

## Código consultado (somente leitura)
- https://github.com/MarcusVsc1/BlueMoonPCGLabTests/tree/731cc3af659f8746b8f1ad677e3677cf14bf6a0a
- https://github.com/MarcusVsc1/BlueMoonPCGLabTests/blob/731cc3af659f8746b8f1ad677e3677cf14bf6a0a/model/AdventureObstacleSelectionPolicy.js
- https://github.com/MarcusVsc1/BlueMoonPCGLabTests/blob/731cc3af659f8746b8f1ad677e3677cf14bf6a0a/model/AdventurePhasePublication.js

## Documentos recuperados
- `C:\sokoban\BlueMoon_Aventura_14F5R2_relatorio.md` (23/12): evidência do encerramento da 14F, no checkout local `5021a76` com as alterações da 14F.5R1. Mesmas 100 seeds naturais de F1 da 14F.5; 10 casos de determinismo e 5 de sync/Worker em Node. Sem validação manual ou repetição do Tradicional.
- `C:\sokoban\BlueMoon_Aventura_14F4B1R1_retificacao_relatorio.json` (22/12): retificação da R1 no checkout local sobre `85a6acc`; remoção das regras 1/2, centralização da alavanca 24×24, validação por teclado no Edge headless (seed 55 e regressão 2019) e testes dirigidos. Sem validação presencial, campanha ampla ou commit/push.
- `C:\sokoban\BlueMoon_Aventura_14F4B1R1_relatorio.json` (22/12): reprodução por teclado na seed 55, causas e verificação de renderização, acionamento e revisita, incluindo a regressão 2019. Contém a descrição das regras 1/2 posteriormente removidas; ver relatório de retificação. Sem validação presencial após o patch.
- `C:\sokoban\BlueMoon_Aventura_14F4B1_relatorio.json` (22/12): coordenadas antes/depois no checkout local, comprovação em runtime Edge e matriz dirigida de planejadores. Sem aprovação manual após a correção.
- `C:\sokoban\BlueMoon_Aventura_14F4B_relatorio.json` (22/12): checkout local sobre `85a6acc`, seleção natural funcional, diagnóstico de recusas e testes focados em Node/Edge com Worker real. Sem validação presencial ou campanha ampla.
- BlueMoon_Aventura_14F3D_relatorio(1).json: revisão de 22/12, linhas 1–110 e 490–746 consultadas; regra por família e revalidação final. Prevalece sobre roteiro de drenagem antigo.
- BlueMoon_Aventura_14F3D_relatorio.json: linhas 480–683, versão anterior.
- BlueMoon_Aventura_14F3C_relatorio.json: linhas 1300–1406.
- BlueMoon_Aventura_14F3B_relatorio(1).json: linhas 2080–2183.
- Blue_Moon_Roguelike_Design_Consolidado_v2.pdf, 22 páginas, 29/11: visão e hipóteses; substitui proposta de cache/manifesto de IA anterior.
- Blue_Moon_Roguelike_Resumo_de_Design.pdf, 10 páginas: histórico, não autoridade para decisões superadas.
- Contexto recuperado das conversas Blue Moon (novembro/dezembro), incluindo decisões de runtime, controles, áudio, Worker, elites, puzzles e sprites. Cobertura parcial; detalhes sem evidência específica devem ser reconfirmados.

## Atualização recomendada
Em cada etapa autorizada, atualizar 00 com base Git e estado local, 07 com marco e evidência, e documento temático com regra alterada. Registrar data, status, comando, seed/configuração, resultado, limitações e se houve aprovação humana. Remover ou marcar regras superadas explicitamente. Não incluir credenciais, logs volumosos, relatórios brutos ou dados pessoais desnecessários. Manter AGENTS.md curto e usar memória temática sob demanda.

## Revisão documental 2
Base integral: ZIP BlueMoon_memoria_compartilhada(1).zip e AGENTS(1).md enviados pelo usuário; os AGENTS eram idênticos. Contexto recuperado da conversa de 22/12 confirma o marco 14F.3D e não contém evidência de 14F.4 implementada. Os relatórios são citados pela memória anterior e pelo contexto recuperado, não reexecutados nesta revisão. Nenhuma nova consulta ao GitHub nem inspeção da árvore Windows. Documentos 09–11 são protocolo operacional recomendado, não decisões novas de gameplay. A queixa de erros no OpenCode não veio acompanhada de logs específicos; não atribuir causa comprovada ao agente.
