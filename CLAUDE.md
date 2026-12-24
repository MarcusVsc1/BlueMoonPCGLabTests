# Blue Moon Roguelike — instruções para Claude Code

@AGENTS.md

## Autoridade e contexto

- O `AGENTS.md` da raiz é a fonte canônica das regras compartilhadas entre Claude Code, OpenCode e Codex. Não o substitua nem duplique seu conteúdo aqui.
- Ordem de precedência: decisão explícita mais recente do usuário > `AGENTS.md` > código e testes da árvore de trabalho atual > memória e relatórios históricos.
- O código e os testes atuais descrevem a implementação. Diferencie comportamento implementado, decisão validada, proposta e pendência. Não trate relatórios antigos, versões experimentais ou propostas como especificação vigente. Se houver conflito relevante, exponha-o antes de alterar o comportamento.
- Preserve alterações locais do usuário.
- A memória compartilhada está em `memory/`: comece por `memory/00-estado-atual.md` e use o índice para consultar apenas os documentos pertinentes. Atualizações seguem o protocolo de `memory/11-*` e as regras do `AGENTS.md`. Não invente caminhos, regras ou decisões.

## Fluxo de trabalho

1. Leia as instruções aplicáveis e identifique o escopo solicitado. Não avance de marco sem solicitação explícita.
2. Se houver grafo Graphify disponível e atualizado, use-o para localizar componentes, dependências e testes; confirme as informações no código-fonte antes de editar. Sem grafo (não há `graphify-out/` neste checkout) ou desatualizado, use busca direta; não bloqueie a tarefa nem regenere o grafo automaticamente.
3. Reutilize a implementação nativa e identifique a causa do problema antes de corrigir. Não invente regras de gameplay para satisfazer testes.
4. Faça a menor alteração correta, preservando a arquitetura e os contratos existentes. Não introduza refatorações, dependências ou mudanças de balanceamento fora do escopo.
5. Execute testes diretamente relacionados ao comportamento alterado, incluindo regressões de componentes dependentes e compartilhados quando pertinentes. Dimensione a validação conforme o risco, evitando campanhas amplas sem justificativa. Não há `package.json`: os testes são scripts Node executados diretamente (por exemplo, `node tests/...`); não instale dependências. Diferencie resultados automatizados de validação humana no navegador.
6. Se identificar problemas preexistentes ou oportunidades de melhoria fora do escopo, registre-os brevemente como pendências. Não os corrija sem autorização, salvo quando forem indispensáveis para a correção solicitada.
7. Entregue um resumo breve: alterações, arquivos, testes executados, resultados e pendências reais. Não declare sucesso sem evidência.

## Plugins e skills

- Ponytail, se ativo: use a simplicidade como critério, não como justificativa para eliminar abstrações necessárias, certificação, testes ou contratos arquiteturais.
- Agent Skills: selecione somente as relevantes à tarefa. Não execute um ciclo completo de especificação, planejamento, revisão e entrega para uma correção trivial. As instruções do projeto prevalecem sobre recomendações genéricas.
- Graphify: é um índice auxiliar, não uma fonte de verdade. Evite indexação ampla de assets e artefatos gerados sem necessidade.
- Não instale dependências, altere configurações globais, envie código a serviços externos ou publique alterações sem autorização.

## Cuidados específicos do Blue Moon

- Preserve os modos Tradicional e Aventura e os componentes compartilhados; não generalize regras de um puzzle para outros. Em geração procedural, preserve determinismo, contratos de geração/solver/runtime, certificação e equivalência Sync/Worker quando o planejamento ou a geração for afetado (ver `memory/10-contratos-regressao.md`).
- Prefira testes automatizados que exercitem geração e sorteio reais, além de casos dirigidos quando pertinentes. Não altere testes para mascarar regressões.
- Use a estrutura nativa de agentes e componentes reutilizáveis. Evite bundles monolíticos e nomes de laboratório no código definitivo.
- Edge e LibreWolf são os navegadores de validação do usuário. Testes headless não equivalem a validação manual.
- Entregas e relatórios seguem o `AGENTS.md` e o pedido atual. Não gere instaladores, ZIPs ou relatórios extensos automaticamente; relatórios de entrega ficam fora da pasta do jogo.
- Não edite `backups/`, `audit/` ou relatórios históricos como parte de uma correção de código.
- Não faça commit, push ou operação destrutiva no Git sem autorização explícita.
- Economia de contexto: leia arquivos sob demanda; não carregue toda a memória, o repositório ou relatórios JSON extensos por padrão. Ajuste o esforço de planejamento e validação à complexidade e ao risco, sem sacrificar a correção.
