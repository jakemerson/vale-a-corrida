# Vale a Corrida

## Problema e público

Motorista de aplicativo decide no feeling. A oferta de R$ 14,00 por 12 minutos parece boa até ele somar combustível, desgaste, parcela do carro e os 25% do aplicativo. O resultado aparece no fim do mês: rodou muito, faturou bem e sobrou pouco — às vezes prejuízo.

O público é o motorista que roda por conta própria em Uber, 99 ou InDrive, com carro próprio, financiado ou alugado. Ele está parado, com o celular na mão, e precisa de uma resposta em segundos: **aceitar ou recusar**.

## Fluxo principal

1. Na primeira abertura, o motorista ajusta o perfil do carro em **Carro**: consumo, preço do combustível, desgaste por km, custo fixo mensal, km por mês e comissão do aplicativo.
2. Recebe uma oferta e abre **Corrida**. Digita o valor bruto, os km até o passageiro (opcional), os km da viagem e os minutos totais.
3. O resultado aparece na hora: lucro real, ganho por km, ganho por hora, tarifa mínima de equilíbrio e semáforo (vale a pena / no limite / prejuízo).
4. Se a oferta estiver no limite, abre a simulação **e se** e altera valor, km ou minutos para ver quanto precisaria mudar.
5. Tocando em **Adicionar corrida**, a oferta entra no **Meu dia**, com totais, ticket médio, meta e quanto falta.
6. No fim do dia, copia o resumo para o WhatsApp ou para as notas.

## Requisitos

### Perfil do veículo (local)

- Consumo médio em km/L e preço do combustível em R$/L.
- Desgaste por km informado direto **ou** montado por componentes: pneus (preço do jogo ÷ durabilidade), manutenção (custo da revisão ÷ intervalo) e depreciação (valor do carro × depreciação anual ÷ km por ano).
- Custo fixo mensal (parcela/aluguel, seguro, IPVA) rateado por km rodados no mês, com estimativa de km/mês.
- Comissão do aplicativo em porcentagem, de 0% a 100%.
- Perfil salvo em `localStorage` e recuperado ao recarregar; JSON corrompido não pode quebrar a tela.

### Cálculo da corrida

- Entradas: valor bruto, km até o passageiro (opcional), km da viagem, minutos totais.
- Comissão incide sobre o valor bruto. Receita líquida = bruto − comissão.
- Combustível e desgaste consideram o km total (deslocamento + viagem).
- Custo fixo por km = custo fixo mensal ÷ km/mês; aplicado sobre o km total.
- Lucro = receita líquida − combustível − desgaste − custo fixo.
- Lucro por km e lucro por hora; km zero ou minutos zero não geram divisão por zero.
- Tarifa mínima de equilíbrio = custo total ÷ (1 − comissão). Com comissão de 100%, não existe tarifa de equilíbrio.
- Semáforo: prejuízo se lucro < 0; **vale a pena** se lucro por km ≥ 25% do custo total por km; caso contrário, **no limite**.
- Valores em reais formatados em pt-BR.

### Histórico do dia

- Adicionar e remover corridas com os valores da oferta e o resultado calculado no momento.
- Totais de lucro, km, tempo, receita bruta, ticket médio e quantidade.
- Meta diária de lucro com barra de progresso e valor que falta.
- Resumo do dia copiável (Clipboard API) e compartilhável quando o navegador suportar `navigator.share`.

### Extras do MVP

- Simulação **e se** por passos de valor, km e minutos, sem alterar a oferta original.
- Comparação visual entre custo total por km e receita líquida por km.
- Tema claro e escuro persistido, com preferência do sistema como padrão.

### Interface

- Mobile-first, em português, uma única cor de destaque (azul de sinalização), semáforo apenas em verde/âmbar/vermelho.
- Contraste WCAG AA ou superior, alvos de toque ≥ 44 px, foco visível, `aria-live` no resultado e nos avisos.
- Estados vazios claros, feedback imediato ao adicionar/copiar e nenhum backend, cadastro ou API externa.
- Build estático com `base: './'`, sem dependência de recursos externos obrigatórios.

## Fora do MVP

- Login, sincronização entre aparelhos e backend.
- Integração automática com Uber, 99 ou InDrive.
- Mapa, rota real, trânsito, tarifa dinâmica e geolocalização.
- Controle de despesas, abastecimentos, impostos, IR e folha de pagamento.
- Histórico de dias anteriores, gráficos e relatórios mensais.
- Metas por período, lembretes e notificações.
- Assinatura, pagamento ou anúncios.

## Critérios de aceite

- Calcular combustível, desgaste, comissão, custo fixo, lucro, R$/km, R$/h, equilíbrio e semáforo com testes automatizados.
- Não produzir `NaN`, `Infinity` ou valores negativos de custo em entradas zeradas.
- Comissão de 100% resultar em receita líquida zero e equilíbrio indisponível.
- Preservar perfil, corridas, meta e tema após recarregar; tolerar `localStorage` corrompido ou bloqueado.
- Adicionar e remover corridas atualizando todos os totais do dia.
- Passar em `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build`.
- Verificar no navegador: fluxo completo em viewport móvel e desktop, tema claro/escuro, console limpo e recarregamento com dados preservados.

## Pendências

- Avaliar meta de lucro por hora como alternativa ao semáforo por margem.
- Estudar importação de custos fixos por tipo de veículo (financiado, alugado, próprio).
- Definir se o histórico deve virar semanal/mensal em versão futura.
