# Homologação obrigatória: ordem de entrega de webhooks

Não abrir adesões v2 enquanto houver perda silenciosa de uma comissão elegível. Este roteiro não é uma correção nem descreve um incidente em produção. A versão do rascunho ignora a fatura quando `stripe_subscription_id` ainda não está no pedido e verifica o estado atual da assinatura em vez do estado na competência paga. A [Stripe não garante a ordem de entrega](https://docs.stripe.com/webhooks#event-ordering).

## Cenários no Supabase e Stripe isolados

Use afiliado e comprador fictícios de titulares distintos, pedido vinculado na faixa inicial, taxa de inscrição liquidada de R$ 500 e primeira fatura mensal de R$ 100. Saída esperada: uma comissão de R$ 35 e outra de R$ 3, em conferência, nenhuma transferência. Nunca replique eventos reais ou envie Pix.

| Caso | Entrega simulada | Resultado obrigatório |
| --- | --- | --- |
| Fatura cedo | Entregar a primeira `invoice.paid` antes de registrar a sessão que vincula a assinatura. | Fatura preservada para reconciliação; ao validar o vínculo, **uma** candidata de R$ 3. Não creditar a outro pedido nem descartar silenciosamente. |
| Cancelamento posterior | Fatura genuinamente paga durante a vigência; tentar entrega apenas após a assinatura encerrar. | A candidata anterior permanece elegível para revisão. Nenhuma comissão de competência posterior ao término. Cancelamento já programado não é encerramento imediato. |
| Reentrega e concorrência | Entregar o mesmo evento e eventos distintos para a mesma fatura, antes e depois do vínculo, inclusive em paralelo. | Uma única candidata pela referência da fatura, com a faixa original do pedido. |
| Cobrança não elegível | Falha, zero, teste em produção, crédito sem recebimento, pagamento fora do Stripe ou comprador incompatível. | Não liberar para Pix; informação inconclusiva exige revisão, não pagamento. |
| Disputa/estorno | Antes e após a conferência; simular estorno parcial e total. | Reter, conciliar o valor efetivamente recebido e não gerar nova comissão. |
| Sem correspondência | ID de assinatura desconhecido ou associação impossível de provar. | Nunca adivinhar pelo e-mail. Pendência isolada, visível ao operador, com motivo e saída explícita; sem dados desnecessários. |

## Critério para a correção

A confirmação 2xx deve vir depois de guardar a evidência necessária ou comprovar que o evento não se aplica. Conciliar o vínculo com identificadores e metadados comprovados no provedor, o período com a fatura e a vigência à data do pagamento, não com o estado de hoje. Reprocessar pendências quando o vínculo for gravado e prever recuperação após falha. Manter deduplicação por fatura, escopo mínimo, isolamento entre ambientes e conferência manual de caixa e titularidade. Não habilitar repasses no teste.
