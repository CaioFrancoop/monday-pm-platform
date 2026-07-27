# Gestão de Projetos

Camada de inteligência, acompanhamento gerencial e documentação de projetos, sincronizada com o Monday.com.

- **Stack**: Next.js 16 (App Router) + TypeScript + Tailwind + shadcn/ui, Prisma 7 + Neon Postgres, NextAuth v5, Recharts.
- **Setup, variáveis de ambiente, token do Monday, rodar local e deploy**: [`docs/SETUP.md`](docs/SETUP.md)
- **Arquitetura**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Banco de dados**: [`docs/DATABASE.md`](docs/DATABASE.md)
- **Rotas de API**: [`docs/API.md`](docs/API.md)

## Quickstart

```bash
pnpm install
pnpm exec prisma migrate dev --name init
pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## Status do desenvolvimento

MVP completo (Fases 0-4 do plano de execução): fundação, integração com o Monday, página de projeto com observações, dashboards (Cronograma/Indicadores/Coordenador) e Configurações/Relatórios.

Estrutura preparada, mas **não implementada**, para: notificações por e-mail/WhatsApp, integração com Teams/Slack, previsão de atraso por IA, relatórios em PDF, dashboards personalizados por usuário, controle de capacidade da equipe, exportação para Excel/Power BI e fluxo de aprovações.
