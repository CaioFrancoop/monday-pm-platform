# Arquitetura

## Visão geral

O sistema é uma camada de inteligência e governança de projetos que usa o **Monday.com como fonte de dados operacional** (projetos, atividades, responsáveis, prazos) e adiciona funcionalidades que o Monday não oferece: dashboards executivos, indicadores de performance, observações estruturadas por etapa e um painel dedicado ao Coordenador de Projetos.

**Stack**: Next.js 16 (App Router) full-stack, TypeScript, Tailwind CSS + shadcn/ui, Prisma 7 + Neon Postgres, NextAuth v5, Recharts.

## Por que Next.js full-stack, e não um backend separado (NestJS)?

- Hospedagem alvo é a Vercel — um único deploy serverless é mais simples e barato que orquestrar dois serviços.
- NextAuth funciona nativamente no mesmo processo Next.js.
- Cron jobs (sync automática) só fazem sentido chamando rotas do próprio Next.js.
- Para não perder organização, os princípios de Clean Architecture / Repository / Service são aplicados **dentro** do Next.js, em `src/modules/*`.

**Regra de ouro do projeto**: componentes React (Server ou Client) nunca importam o Prisma Client nem chamam a API do Monday diretamente. O fluxo é sempre:

```
Componente → Service (src/modules/*/​*.service.ts) → Repository (*.repository.ts) → Prisma
Sync        → monday-client.ts (único ponto de acesso à API do Monday) → sync.service.ts → Prisma
```

Server Components chamam os `services` diretamente (in-process, sem round-trip HTTP — é o padrão idiomático do App Router). As rotas em `src/app/api/*` existem para mutações vindas do client (formulários, botões) e para a automação externa de sincronização.

## Estrutura de pastas

```
src/
├── app/
│   ├── (auth)/login/                 rota pública de login
│   ├── (dashboard)/                  rotas protegidas (shell com sidebar/topbar)
│   │   ├── dashboard/                KPIs executivos
│   │   ├── projetos/[projectId]/     listagem + página completa do projeto (abas)
│   │   ├── indicadores/              Performance + Analítico
│   │   ├── cronograma/               prazos/desvio/semáforo de todos os projetos
│   │   ├── observacoes/              (placeholder — observações vivem na página do projeto)
│   │   ├── historico/                timeline global
│   │   ├── relatorios/               exportação CSV
│   │   ├── configuracoes/            usuários + boards do Monday (admin)
│   │   └── coordenador/              área exclusiva do Coordenador
│   └── api/                          Route Handlers (ver docs/API.md)
├── modules/                          regra de negócio, sem depender do Next.js
│   ├── monday-sync/                  client GraphQL, mappers, sync engine
│   ├── projects/                     listagem, filtros, cronograma, atividades
│   ├── observations/                 CRUD de observações/checklist/comentários/anexos
│   ├── history/                      HistoryLog (timeline)
│   ├── dashboard/                    KPIs do dashboard principal
│   ├── analytics/                    Performance/Analítico
│   ├── coordinator/                  alertas, pendências, weekly review
│   ├── users/                        gestão de usuários
│   └── search/                       busca global
├── components/
│   ├── ui/                           primitivos shadcn (Base UI)
│   ├── layout/                       Sidebar, Topbar, busca global
│   ├── dashboard/                    KpiCard, HealthBadge, SemaphoreDot, Panel
│   ├── charts/                       wrappers Recharts
│   ├── projects/                     abas da página do projeto
│   ├── coordinator/ e settings/      painéis client-side (Weekly Review, Usuários, Boards)
│   └── history/                      Timeline e HistoryTable
├── lib/                              db.ts, auth.ts, rbac.ts, dates.ts, csv.ts, errors.ts...
└── generated/prisma/                 Prisma Client gerado (não editar; git-ignored)
```

## Autenticação e autorização

- **NextAuth v5** com Credentials Provider (e-mail/senha, hash bcrypt) + Prisma Adapter (pronto para futuros provedores OAuth, ex. SSO Microsoft/Google).
- Sessão via JWT (obrigatório para Credentials).
- `src/proxy.ts` (o antigo `middleware.ts` — Next.js 16 renomeou a convenção) protege todas as rotas exceto `/login` e `/api/*`.
- `src/lib/auth.config.ts` contém a config "edge-safe" (sem Prisma) usada pelo proxy; `src/lib/auth.ts` estende com Prisma Adapter + Credentials, usado pelas rotas de API (Node.js runtime).

### Perfis (RBAC)

| Perfil | Visão de projetos | Edição |
|---|---|---|
| ADMINISTRADOR | Todos | Tudo, incl. Configurações e usuários |
| DIRETOR | Todos | Somente leitura estratégica |
| COORDENADOR | Todos | Observações/edição de qualquer projeto + Área do Coordenador |
| GERENTE_PROJETOS | Só os projetos em que é `ProjectMember` | Só nos projetos em que atua |
| CONSULTOR | Só os projetos em que é `ProjectMember` | Só nos projetos em que atua |

Implementado em `src/lib/rbac.ts` (checagens de perfil) + `ProjectMember` (checagens escopadas por projeto, resolvidas em cada `service.ts`). A regra é aplicada na camada de serviço — não apenas escondendo botões na UI — então vale tanto para a UI quanto para chamadas diretas à API.

## Motor de sincronização com o Monday

1. **`src/modules/monday-sync/monday-client.ts`** — único ponto de acesso à API GraphQL do Monday (`https://api.monday.com/v2`), autenticado via `MONDAY_API_TOKEN`.
2. **Mapeamento**: a estrutura da conta é *1 board = 1 projeto*. Cada projeto vem de um `MondayBoardMapping` (configurável em Configurações), e os itens/subitens do board viram `Item` (atividades).
3. **Extração de campos** (`mappers/item-mapper.ts`): status vem da coluna do tipo `status`/`color`; datas de colunas `date`/`timerange`, classificadas por título (início/entrega) com heurística de fallback; responsável vem da coluna `people`, resolvido para um `User` interno por e-mail.
4. **Idempotência**: todo upsert é chaveado pelo ID do Monday (`mondayItemId`, `mondayBoardId`, `mondayUpdateId`) — rodar a sincronização várias vezes não duplica registros.
5. **Saúde e progresso**: calculados após cada sync (`project-aggregates.ts`) a partir das atividades de nível superior — atraso em atividade aberta vira 🔴, prazo em 7 dias vira 🟡, senão 🟢.
6. **Logs**: cada execução grava um `SyncLog` (contadores, erros, quem disparou) e, por projeto, um `HistoryLog` quando algo realmente mudou.
7. **Disparo**: botão "Sincronizar Agora" (`POST /api/sync`, autenticado, rate-limited) e cron automático a cada 10 min via GitHub Actions chamando `POST /api/cron/sync` (protegida por `CRON_SECRET`). Ver `docs/SETUP.md` para como trocar para Vercel Cron nativo.

### Etapas/fases do projeto

Cada board "Subelementos de Projeto - X" (o que sincronizamos) tem um board irmão "Projeto - X" (`MondayBoardMapping.phaseBoardId`, autodetectado por nome ao mapear um board) organizado por grupos que são as fases reais do projeto (Planejamento, Identificação, Mapeamento, Análise, Otimização, Finalização). Cada item do board de fases tem **subitens nativos do Monday que são, na prática, os itens do board de Subelementos** (mesmo ID) — é por esse ID, não pelo nome, que casamos cada atividade com sua fase (`fetchBoardPhaseMap` em `board-fetcher.ts`, gravado em `Item.phaseLabel`/`Item.phaseOrder`). A etapa atual de um projeto (`getPhaseDeviationsByProject`/`computeCurrentStages` em `project.service.ts`) é a fase, na ordem do board, com trabalho em aberto mais antigo — metodologicamente, o projeto não avança de fase enquanto a anterior ainda tem pendências.

## Identidade visual

Azul `#2563EB` como cor primária, verde/laranja/vermelho para o semáforo de saúde (`--success`/`--warning`/`--danger` em `src/app/globals.css`), tema claro/escuro via CSS variables (shadcn/Base UI). Componentes seguem o padrão shadcn "base-nova" sobre Base UI (não Radix) — atenção ao usar o prop `render` em vez de `asChild` para composição polimórfica (ex.: `<DialogTrigger render={<Button>...</Button>} />`).

## Limitações conhecidas (documentadas no código onde relevante)

- **SPI / desvio de cronograma**: calculados com as datas disponíveis (`plannedStartDate`/`plannedEndDate`/`currentEstimatedEndDate`); como a Fase 1 não distingue reestimativas manuais, o desvio tende a 0% até que uma reestimativa seja registrada.
- **Lead Time**: usa a data de primeira sincronização do item como proxy de "criação", já que a API do Monday não expõe o `created_at` do item nas queries usadas.
