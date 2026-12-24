# Blue Moon — instruções compartilhadas para agentes (v3)

Projeto JavaScript de Action Roguelike para navegador.
Repositório: https://github.com/MarcusVsc1/BlueMoonPCGLabTests
Diretório: `C:\Users\Marcus\Documents\BlueMoonPCGLabTests`.

## 1. Regras prioritárias e autoridade de design

- Implemente exclusivamente o comportamento solicitado. Preserve todo comportamento existente não abrangido pela alteração.
- Não invente regras de gameplay, restrições, pré-condições, exceções, parâmetros de balanceamento ou mudanças de UX sem aprovação explícita do usuário.
- Reutilize as implementações e contratos nativos. Não crie uma segunda implementação de combate, colisão, coleta, interação, animação ou inventário quando a existente atende ao requisito.
- Uma recompensa associada a um puzzle não implica novas regras de coleta ou interação. Por exemplo, uma alavanca sobre espinhos segue a colisão nativa da espada; não exige célula central, contato dos pés com espinhos ou percurso especial. Preserve as condições de liberação efetivamente aprovadas.
- Se uma decisão de design não estiver definida, preserve o comportamento existente. Se isso impedir a implementação, apresente a dúvida e aguarde autorização.
- Testes, código e memória não transformam comportamentos não autorizados em decisões de design. A decisão explícita mais recente do usuário prevalece. Não altere gameplay para satisfazer testes.
- Estas instruções prevalecem sobre orientações genéricas ou antigas dos arquivos de memória e protocolos de trabalho. Em conflito com uma decisão específica do usuário, siga a decisão explícita mais recente.

## 2. Antes de trabalhar

- Leia `memory/00-estado-atual.md` e consulte somente as seções pertinentes dos documentos temáticos. Use o índice de 00. Não releia todo o histórico, relatórios ou repositório a cada tarefa.
- Consulte as seções relevantes de `memory/09-fluxo-agente.md` e `memory/10-contratos-regressao.md` conforme o escopo.
- Confira `git status --short`, `git log -1` e o diff dos arquivos pertinentes. Não suponha que main remoto contém as últimas correções locais.
- Preserve alterações existentes. Não faça commit, push, reset destrutivo ou alteração remota sem autorização explícita.
- Identifique a regra vigente, sua implementação nativa e a causa provável do problema antes de editar.
- Preserve o modo Tradicional e os contratos nativos de combate, colisão, puzzles e inventário.

## 3. Implementação e controle de custo

- Prefira a menor alteração correta, sem duplicação de lógica. Não refatore módulos não relacionados nem antecipe marcos futuros.
- Corrija a causa, não apenas o sintoma. Não adicione camadas, adaptadores, fallbacks ou abstrações sem necessidade demonstrável.
- Em correções pontuais, faça uma investigação inicial localizada. Se não identificar a causa, ou se a correção exigir ampliação substancial do escopo, pare e apresente o diagnóstico parcial. Não inicie ciclos indefinidos de tentativa e erro.
- Se um teste falhar, investigue somente a falha pertinente. Não corrija regressões preexistentes ou problemas incidentais sem autorização. Informe-os separadamente.
- Não repita testes aprovados sem alteração relevante. Não execute campanhas amplas, auditorias, múltiplos navegadores ou replays extensos por precaução.
- Ao retomar trabalho interrompido, aproveite o diff e as evidências existentes. Não reinicie a investigação sem motivo.

## 4. Validação proporcional

- Correção visual: inspeção localizada; validação visual pelo usuário.
- Bug localizado: teste direcionado da causa e do comportamento esperado, quando pertinente. Validação de jogabilidade pelo usuário.
- Nova mecânica: testes unitários e integração diretamente pertinentes.
- Geração procedural: seeds representativas, determinismo e certificados afetados.
- Alteração no planejamento Worker: equivalência sync/Worker e publicação atômica nos casos pertinentes.
- Certificação ampla: somente em marco destinado a isso ou mediante solicitação explícita.
- Não automatize percursos completos de gameplay para correções pontuais sem autorização. Se a validação manual for necessária, forneça seed, URL e instrução curta.
- Não confunda teste headless com validação humana. Não use fixtures como prova de distribuição natural. Não certifique uma regra de gameplay não aprovada. Ajuste testes que codificam comportamentos indevidos, sem mascarar falhas legítimas.

## 5. Contratos técnicos e entrega

- Seed + versão + configuração determinam o plano. Preserve determinismo, certificados, equivalência sync/Worker e publicação atômica.
- Edge e LibreWolf são os navegadores-alvo; HTTP de mesma origem para Worker. Alvo 576×384, 60 FPS.
- Trabalhe diretamente no repositório local. Não gere ZIP ou instalador salvo solicitação explícita. Quando solicitado, prefira ZIP completo e instalador Windows simples, sem dependência de Node para instalação.
- Sprites: preferir processamento convencional para redimensionar, transparência e ancoragem; validar movimento no RPG Maker MV antes de incorporar.
- Comunicação em português; interface usa “Partida”, não “Run”.
- Para correções pontuais, entregue resumo breve: causa, arquivos alterados, testes efetivamente executados, limitações e reprodução manual quando pertinente. Não gere relatório JSON extenso por padrão.
- Para marcos relevantes ou quando solicitado, registre comandos, resultados, limitações, seeds e URLs reproduzíveis. Relatórios fora da pasta do jogo, no diretório indicado pelo usuário.
- Não declare conclusão, aprovação manual ou testes executados sem evidência correspondente.

## 6. Memória e continuidade

- Atualize apenas os documentos pertinentes ao concluir trabalho autorizado. Registre data, evidência, escopo e status de forma concisa. Use as seções pertinentes do protocolo de `memory/11-*`.
- Não promova proposta a decisão nem teste automatizado a aprovação manual. Código local e testes descrevem a implementação, não autorizam mudanças de design. Consulte `memory/08-fontes.md` quando necessário.
- Não avance de marco sem autorização. Se houver trabalho pendente, registre-o claramente para continuidade por outro agente.

## Economia de validação

- Preservar um contrato existente não implica recertificá-lo a cada alteração.
- Execute somente testes diretamente relacionados ao código modificado.
- Priorize testes existentes. Não crie novas suítes quando a cobertura atual for suficiente.
- Não execute campanhas de seeds, testes completos de navegador ou auditorias abrangentes sem solicitação explícita.
- A validação manual pelo usuário é suficiente para aspectos visuais e de jogabilidade diretamente observáveis.
- Não repita testes já aprovados quando o código correspondente não tiver sido alterado.
- Certificações amplas ficam reservadas ao encerramento de marcos expressamente designados.