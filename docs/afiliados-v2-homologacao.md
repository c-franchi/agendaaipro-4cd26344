# Afiliados v2 · implementação para homologação
A minuta propõe faixas de 7%/3%, 8,5%/4% e 10%/5%, por 0–4, 5–9 ou 10+ clientes cuja comissão de inscrição foi paga e cujo titular foi validado. A faixa é fixada antes do checkout. Clientes legados não são migrados nem têm suas taxas reduzidas. Texto e regras não estão publicados.

Antes de liberar:
- Confirmar faixas, carência mínima de 30 dias, calendário de Pix, identificação legal do operador, tratamento de dados, termos/Pix/tributos com jurídico e contabilidade. Autonomia precisa existir na prática: nenhuma meta obrigatória, escala, comando sobre a divulgação ou exclusividade.
- Testar em Supabase/Stripe isolados com titulares reais fictícios, recusas, links, custo zero, meses ativos e cancelados, débito duplicado, pagamento fora do Stripe, estornos e disputas. Dia 15 é prazo operacional proposto, não pagamento automático.
- Implantar a migração pendente só após aprovação. Ela inicia com adesões fechadas. Depois homologar o webhook com `AFFILIATE_V2_ENABLED=true`, frontend e reversões. Só após validar o conjunto e o contrato abrir as adesões alterando `accepting` para a versão vigente. Não testar em produção.
- Antes de qualquer liberação, definir o cadastro restrito que emite uma referência estável AGID para cada titular verificado (mesma pessoa/empresa → mesma referência mesmo se mudar de e-mail). Não usar CPF ou CNPJ como referência. O sistema bloqueia coincidência entre as duas referências, referências alteradas ou repetidas em afiliados/pedidos distintos. Sem esse cadastro operacional, manter adesões fechadas.
- Em duplicidade comprovada, nenhum repasse. Identidades com contas/e-mails totalmente distintos exigem conferência privada de titularidade do adquirente, comprador e afiliado; só variáveis da conta ou apelidos Gmail não bastam. Documentos e chaves Pix não devem ser digitados em notas ou protocolos. A evidência fica em canal restrito, vinculada ao protocolo de revisão. Confirmar cliente novo e evitar dupla contagem de beneficiários por contas distintas. Se for impossível identificar, não aprovar; permitir contestação privada.
- Stripe pode marcar a fatura como paga sem liquidação em cartão. Antes de liberar e novamente antes de pagar por Pix, conferir titular, recebido líquido, assinatura no período da cobrança, reembolsos, créditos, contestação e cadastro fiscal. Se houve ajuste parcial, não liberar o valor original: conciliar manualmente antes do repasse. V2 não envia Pix, nem tem KYC ou tratamento automático completo de estornos/disputas, nem reconciliação automática de faturas tardias. Não abrir adesões sem responsável definido para essa rotina.
- Se precisar interromper: desative `accepting` para novas adesões, mantenha fluxo de comissões anteriores e preserve aceites/auditoria. O rollback é propositalmente destrutivo apenas em ambiente vazio; recusa se houver adesão ou novo registro. Migração pendente não foi aplicada.

Teste SQL local: instale `@electric-sql/pglite` no ambiente de teste e use `node tests/sql/affiliate-v2-test.mjs`; também aceita `PGLITE_MODULE` com caminho para módulo existente. O script monta um banco temporário em memória, verifica migração/rollback sem tráfego externo e usa apenas dados fictícios.

### Conferir a cópia do contrato antes de abrir inscrições

- Em **Área do afiliado → Meu contrato**, a nova adesão mostra o documento da versão vinculada ao aceite e sua data/hora (UTC). Publique novas condições com **outro identificador de versão**: não altere o documento de uma versão existente.
- Com novas inscrições pausadas, o contrato de quem já aceitou continua disponível; a página pública informa a pausa. Erro na consulta não oferece os termos anteriores como substituto.
- Uma conta do programa anterior vê os termos anteriores, sem registro inventado de aceite; conta sem adesão ou acesso anônimo não recebe dados de outra pessoa.
- Na homologação, valide com dois perfis fictícios (anterior e nova adesão) e uma terceira conta sem vínculo. Alterne pausa/abertura, recarregue, troque de conta na mesma aba e simule falha na consulta.

### Validação de autenticação e abertura

- A inscrição em modo afiliado envia o retorno de confirmação fixo `/auth?redirect=/afiliado` da própria origem. Com e-mail sem confirmação, aguarde o aceite da conta; não tente cadastrar como afiliado. O contrato permanece indisponível para um usuário não autenticado ou não confirmado. Configure URLs exatas de retorno e templates no ambiente isolado antes do teste real; ver documentação do Supabase: https://supabase.com/docs/guides/auth/redirect-urls .
- O acesso existente permanece funcional durante a pausa; erro de consulta/versão incompatível não equivale a inscrições fechadas ou termos autorizados. O programa não encaminha a inscrição para WhatsApp.
- Rode `node scripts/test-affiliate-oauth-return.mjs`, `node scripts/test-affiliate-enrollment.mjs` e `node tests/sql/affiliate-v2-test.mjs`, usando apenas fixtures sintéticas. Os testes de componentes não substituem o E2E de login Google/e-mail de confirmação, nem os testes reais de webhooks em Stripe Sandbox.
