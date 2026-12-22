# Manutenção incremental e passagem de contexto

Atualizar documentação junto da tarefa autorizada, sem commit/push automático. Manter arquivos curtos; relatórios completos ficam fora da pasta do jogo. Não gravar credenciais ou logs brutos.

## Ao terminar uma etapa
- 00: marco, base Git, situação local, escopo aprovado e próxima pendência.
- Documento temático: regra nova ou corrigida, marcando explicitamente regra superada.
- 07: causa, regressão, evidência e pendências, sem duplicar relatórios.
- 08: fonte, data e limitações; 10 somente se mudar contrato.
- Não editar AGENTS a cada patch; apenas quando mudar orientação geral.

## Registro compacto (modelo, não resultado)
```text
Data / marco:
HEAD / alterações locais relevantes:
Escopo autorizado:
Regra vigente e mudança:
Causa comprovada ou hipótese:
Arquivos/símbolos:
Seed/configuração/comando:
Resultado observado:
Status: DD / CA / VM / P / EXP / H
Não testado / bloqueios:
Próximo passo (não autorização):
```

## Passagem para nova sessão
Solicitar ao agente leitura de AGENTS e 00, inspeção do diff e apenas os documentos da tarefa. Fornecer relatório recente se necessário. O agente deve distinguir fatos conhecidos, inferências e pontos que precisa verificar. Não reconstruir toda a história em cada prompt. Se uma decisão do usuário mudar, registrar a substituição e a data em vez de manter instruções contraditórias.

## Prompt inicial sugerido
Leia AGENTS.md e memory/00-estado-atual.md. Identifique os documentos temáticos relevantes para a tarefa que vou informar. Confira o estado local sem modificar arquivos. Informe apenas divergências que afetem a tarefa. Preserve contratos validados e não avance de marco sem autorização. Ao concluir uma implementação autorizada, atualize a memória conforme memory/11-manutencao.md.
