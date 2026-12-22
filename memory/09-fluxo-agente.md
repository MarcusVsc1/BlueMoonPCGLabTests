# Fluxo de trabalho para agentes — revisão 2

Protocolo operacional recomendado para reduzir retrabalho; não altera design.

## Leitura seletiva
| Tarefa | Leia após 00 |
|---|---|
| Geometria, grafos, reservas, puzzles | 01, 02, 05, 10 |
| Chaves, lava, alavancas, recompensas | 02, 03, 05, 07, 10 |
| Combate, elites, HUD, controles, áudio | 04, 07, 10 |
| Worker, publicação, determinismo | 05, 07, 10 |
| Planejamento, narrativa, chefes | 01, 06 |
| Entrega e atualização de memória | 11 |

## Ciclo mínimo
1. Identifique o marco solicitado e o resultado observável. Não assuma que “prossiga” autoriza etapas além do roteiro vigente.
2. Confira status, HEAD, diff local e arquivos relevantes. Preserve trabalho não relacionado; se o estado local divergir da memória, registre a divergência.
3. Localize o fluxo real (gerador → plano/certificado → publicação → montagem → interação → histórico/revisita, quando aplicável). Pesquise símbolos existentes antes de criar módulos ou APIs.
4. Reproduza a falha com seed/configuração e registre o resultado inicial. Separe defeito de geração, integração, renderização, input ou ambiente.
5. Formule uma hipótese verificável e aplique a menor correção que preserve contratos. Não especialize produção por seed de teste. Não use telemetria ou fixture para simular sucesso real.
6. Execute teste focalizado, depois regressões afetadas; compare sync/Worker quando o plano ou publicação mudar. Não repita campanha cara sem justificativa; declare cobertura não executada.
7. Revise diff, informe causa, arquivos, evidência e pendências; atualize memória conforme 11.

## Limite de investigação
Se a mesma falha persistir após duas tentativas sem evidência nova, interrompa a sequência de patches e reavalie a hipótese. Se o ambiente impedir a reprodução, reporte o bloqueio. Não repita comandos idênticos indefinidamente nem declare sucesso para encerrar a tarefa. Este limite é uma recomendação de eficiência, não uma regra de gameplay.

## Autoridade
Design explícito mais recente > proposta antiga. Código local + teste reproduzível determinam implementação; relatório antigo não substitui inspeção. GitHub pode estar atrasado. Divergência entre design e código é um achado, não autorização para reescrever o sistema. Não confundir aprovação automatizada com validação presencial.
