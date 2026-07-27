# Banco de dados

ORM: **Prisma 7** (client gerado com o novo gerador `prisma-client`, saída em `src/generated/prisma` — não versionado, gerado com `pnpm exec prisma generate`). Banco: **Neon Postgres**, acessado em runtime via driver adapter (`@prisma/adapter-neon`, ver `src/lib/db.ts`); Prisma Migrate usa a conexão direta (`DIRECT_URL`).

Schema completo em [`prisma/schema.prisma`](../prisma/schema.prisma). Resumo por grupo:

## Autenticação e usuários

- **User** — `role` (`ADMINISTRADOR` | `DIRETOR` | `COORDENADOR` | `GERENTE_PROJETOS` | `CONSULTOR`), `passwordHash` (bcrypt), `active`. Um usuário pode ter várias `ProjectMembership`, ser autor de observações/comentários, e é referenciado por `assignedItems` (itens do Monday casados por e-mail).
- **Account**, **Session**, **VerificationToken** — tabelas padrão do NextAuth (Prisma Adapter). Sessão real usada é JWT (obrigatório com Credentials Provider); estas tabelas ficam prontas para provedores OAuth futuros.

## Sincronizado do Monday.com

- **MondayBoardMapping** — 1 linha por board mapeado (`mondayBoardId` único). Guarda `active` (liga/desliga sync daquele board), `columnMappings` (JSON livre, reservado para overrides futuros de mapeamento de coluna), `lastSyncCursor`/`lastFullSyncAt` (preparados para sync incremental mais sofisticado no futuro).
- **Project** — 1:1 com `MondayBoardMapping` via `boardMappingId` (`@unique`). **Importante**: a unicidade é pelo `boardMappingId`, não por `mondayBoardId`+`mondayGroupId` — Postgres não deduplica `NULL` em índices compostos, e `mondayGroupId` é sempre nulo no modelo atual (1 board = 1 projeto). `health`/`percentComplete`/`plannedStartDate`/`plannedEndDate` são **calculados** a cada sync a partir dos `Item`s (ver `computeProjectAggregates`), não editáveis manualmente hoje.
- **Client** — clientes; hoje não é preenchido automaticamente pela sync (o Monday não expõe um campo de board-level "cliente" de forma genérica) — associação é manual, pronta para a UI de Configurações.
- **ProjectMember** — join Project↔User com `roleOnProject` (`GERENTE`/`COORDENADOR`/`CONSULTOR`). Gerentes são casados a partir dos **owners do board** no Monday; consultores, a partir da coluna do tipo `people` nos itens — em ambos os casos, por e-mail correspondente a um `User` já cadastrado.
- **Tag** / **ProjectTag** — modelo pronto para tags, ainda não populado pela sincronização (não há uma coluna de "tags" genérica confiável no Monday sem mapeamento manual).
- **Item** — atividades (itens do board) e subitens (`isSubitem`, auto-relação `parentItem`/`subitems`). Único por `mondayItemId`.
- **ColumnValue** — valor bruto de **cada** coluna personalizada de cada item (`itemId`+`columnId` único), incluindo tipo e texto. É o que permite suportar qualquer coluna custom do Monday sem alterar o schema — inclusive dá base para a heurística de detecção de colunas de horas no dashboard Financeiro.
- **MondayUpdate** — updates/comentários do item no Monday, somente leitura.

## Exclusivo do sistema (nunca sincronizado de volta para o Monday)

- **ProjectStage** — etapas de observação (seed: Diagnóstico, Coleta de Dados, Implementação, Finalização), editável.
- **Observation** — observação de um projeto numa etapa; `content` em texto livre.
- **ObservationEdit** — snapshot do conteúdo **anterior** a cada edição (histórico de versões) — `updateObservationContent` cria um registro aqui antes de sobrescrever.
- **ObservationComment**, **ChecklistItem** — comentários e checklist de uma observação.
- **Attachment** — polimórfico via `entityType` (`OBSERVATION` | `PROJECT`) + FK opcional correspondente; arquivos armazenados no Vercel Blob (`url` aponta para lá).
- **WeeklyReview** — painel semanal do Coordenador; `projectId` opcional (nulo = registro geral, não ligado a um projeto específico).
- **HistoryLog** — timeline do sistema. `entityType`/`entityId` genéricos (hoje usados como `"PROJECT"`+id do projeto, ou `"SYSTEM"`/`"USER"` para eventos globais). Alimenta as abas Histórico/Timeline da página do projeto e a página global de Histórico.
- **SyncLog** — uma linha por execução de sincronização, com contadores e erros (JSON).

## Enums

`UserRole`, `ProjectHealth` (GREEN/YELLOW/RED), `ProjectMemberRole`, `AttachmentEntityType`, `HistoryAction`, `SyncStatus`, `SyncTrigger` — todos em `src/generated/prisma/enums.ts` após `prisma generate`.

## Migrações

```bash
pnpm exec prisma migrate dev --name <descricao>   # cria e aplica uma migration local
pnpm exec prisma migrate deploy                   # aplica migrations pendentes (produção/CI)
pnpm exec prisma studio                           # explorar o banco visualmente
```

O seed (`prisma/seed.ts`) roda automaticamente após `migrate dev`/`reset` (configurado em `prisma.config.ts`) e cria as `ProjectStage` padrão + um usuário Administrador inicial.
