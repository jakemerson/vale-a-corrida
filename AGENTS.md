# AGENTS — Vale a Corrida

Guia de manutenção do projeto. As regras da raiz do desafio continuam valendo.

## Produto

Calculadora local-first que diz se uma oferta de aplicativo vale a pena para o motorista. Entrada: perfil do carro e dados da oferta (valor, km, minutos). Saída: lucro real, ganho por km e por hora, tarifa de equilíbrio, semáforo e histórico do dia com meta. Referência completa em `PRD.md`.

## Stack e estrutura

- Vite + React 19 + TypeScript estrito + Lucide React, sem backend.
- `src/ride.ts`: motor puro (comissão, combustível, desgaste, custo fixo, lucro, equilíbrio, semáforo) e utilitários de número/BRL. Toda regra de negócio mora aqui.
- `src/storage.ts`: perfil, corridas, meta e tema em `localStorage`, com sanitização tolerante a JSON corrompido.
- `src/App.tsx`: estado de alto nível, navegação e tema.
- `src/screens/`: tela de corrida, dia e carro. Nenhuma tela replica fórmula do motor.
- `src/ui.tsx`: campos numéricos, cartões e feedback compartilhados.
- `src/styles.css`: tokens de tema claro/escuro e layout mobile-first.
- Testes em `src/*.test.ts` com Vitest.

## Regras de implementação

- Nunca use `any`. Tipos explícitos nas props, entradas e retornos do motor.
- `parseNumber` aceita vírgula, ponto e `R$`; valores inválidos viram `0`. Campos de formulário guardam texto para não perder a vírgula durante a digitação.
- Comissão sempre sobre o valor bruto; combustível e desgaste sempre sobre o km total (deslocamento + viagem).
- Custo fixo por km = custo fixo mensal ÷ km/mês. Se km/mês for zero, o rateio é zero.
- Lucro por km e por hora valem `0` quando km ou minutos forem zero — nunca `Infinity` ou `NaN`.
- Equilíbrio = custo total ÷ (1 − comissão). Com comissão de 100%, o equilíbrio é indisponível.
- Semáforo: lucro negativo = prejuízo; lucro por km abaixo de 25% do custo por km = no limite; acima = vale a pena.
- O histórico guarda o resultado calculado no momento da corrida; mudanças posteriores no perfil não reescrevem o passado.
- Perfil, corridas, meta e tema precisam sobreviver a recarregamentos; sanitize tudo o que vier do `localStorage`.
- Caminhos relativos (`base: './'`) e nenhum recurso externo obrigatório.
- Interface em português, uma cor de destaque, contraste WCAG AA ou superior, alvos ≥ 44 px, foco visível e `aria-live` no resultado/avisos.

## Validação obrigatória antes de concluir

```bash
npm install
npm run typecheck
npm run lint
npm run test
npm run build
```

Depois rode `npm run dev -- --port 5190` e confirme, no navegador: fluxo completo em viewport móvel e desktop, recarregamento preservando dados, tema claro/escuro, console sem erros e captura visual. Encerre o servidor ao terminar.

## Decisões em aberto

- Meta por lucro/hora como alternativa ao semáforo por margem.
- Histórico semanal/mensal e filtros.
- Perfis prontos por tipo de veículo (próprio, financiado, alugado).
- Resumo em PDF; o MVP entrega cópia de texto.
