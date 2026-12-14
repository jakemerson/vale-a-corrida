# Vale a Corrida

Calculadora local-first que responde em segundos se uma oferta de aplicativo vale a pena. Informe o carro uma vez; a cada corrida, digite valor, km e minutos e veja lucro real, ganho por hora, tarifa de equilíbrio e o semáforo de decisão.

Status: **🚀 Publicado** na [vitrine do desafio](https://jakemerson.github.io/desafio-12x12/vale-a-corrida/) (Semana 11).

## O que resolve

Motorista de aplicativo costuma decidir no feeling e descobrir no fim do mês que trabalhou para pagar combustível e depreciação. O app coloca comissão, combustível, desgaste e custo fixo na conta antes do aceite, e mantém o dia organizado com meta e totais.

## Recursos do MVP

- Perfil do veículo salvo localmente: consumo, combustível, desgaste direto ou por componentes (pneus, manutenção, depreciação), custo fixo rateado e comissão.
- Cálculo ao vivo: receita líquida, custos, lucro, R$/km, R$/h, tarifa mínima de equilíbrio e semáforo.
- Simulação "e se" por valor, km e minutos.
- Histórico do dia com totais, ticket médio, meta diária e resumo copiável.
- Tema claro/escuro, interface mobile-first em português, sem backend nem cadastro.

## Stack

Vite + React 19 + TypeScript estrito + Lucide React + CSS com tokens. Testes com Vitest. Nenhum dado sai do navegador.

## Rodar

```bash
npm install
npm run dev -- --port 5190
```

Validação:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run preview
```

Build estático em `dist/`, com caminhos relativos (`base: './'`), pronto para GitHub Pages, Netlify, Vercel ou Railway.

## Documentos

- [PRD.md](./PRD.md) — problema, fluxo, requisitos, fora do MVP e critérios de aceite.
- [AGENTS.md](./AGENTS.md) — stack, arquitetura, regras de implementação e validação.
