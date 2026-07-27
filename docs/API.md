# Rotas de API

Todas as rotas ficam em `src/app/api/**/route.ts` (Next.js Route Handlers). Autenticação via cookie de sessão do NextAuth, exceto `/api/cron/sync` (secret) e `/api/auth/*` (o próprio NextAuth). Respostas de erro seguem `{ "error": "mensagem" }` com o status HTTP apropriado (`401` não autenticado, `403` sem permissão, `404` não encontrado, `400` validação, `500` erro inesperado) — ver `src/lib/api-utils.ts`.

## Autenticação

| Rota | Método | Descrição |
|---|---|---|
| `/api/auth/[...nextauth]` | GET/POST | Handlers do NextAuth (login, logout, sessão, CSRF). |

## Sincronização

| Rota | Método | Auth | Descrição |
|---|---|---|---|
| `/api/sync` | POST | Sessão | Botão "Sincronizar Agora". Rate-limit de 60s entre execuções. |
| `/api/cron/sync` | GET/POST | Header `Authorization: Bearer <CRON_SECRET>` | Chamada pelo GitHub Actions a cada 10 min. |

Ambas chamam `runSync()` (`src/modules/monday-sync/sync.service.ts`) e retornam o `SyncLog` resultante (`boardsSynced`, `itemsCreated`, `itemsUpdated`, `itemsSkipped`, `status`).

## Projetos e observações

| Rota | Método | Descrição |
|---|---|---|
| `/api/projects/[projectId]/observations` | GET | Lista observações do projeto (com stage, autor, checklist, comentários, anexos). |
| `/api/projects/[projectId]/observations` | POST | Cria observação. Body: `{ stageId, title, content }`. Requer ser membro do projeto (ou Admin/Coordenador). |
| `/api/observations/[observationId]` | PATCH | Edita título/conteúdo. Body: `{ title?, content }`. Cria um `ObservationEdit` com o conteúdo anterior. |
| `/api/observations/[observationId]/comments` | POST | Adiciona comentário. Body: `{ content }`. |
| `/api/observations/[observationId]/checklist` | POST | Adiciona item ao checklist. Body: `{ label }`. |
| `/api/observations/[observationId]/checklist/[itemId]` | PATCH | Marca/desmarca item. Body: `{ done: boolean }`. |
| `/api/observations/[observationId]/attachments` | POST | Upload de arquivo (`multipart/form-data`, campo `file`, máx. 20MB). Sobe para o Vercel Blob. |
| `/api/stages` | GET | Lista as etapas de observação (`ProjectStage`). |

## Busca e relatórios

| Rota | Método | Descrição |
|---|---|---|
| `/api/search?q=` | GET | Busca global (projetos, clientes, observações), escopada por perfil. Mín. 2 caracteres. |
| `/api/reports/projects` | GET | CSV de todos os projetos visíveis (`Content-Disposition: attachment`). |
| `/api/reports/schedule` | GET | CSV do cronograma (datas, desvio, dias de atraso/adiantamento). |

## Coordenador

| Rota | Método | Auth | Descrição |
|---|---|---|---|
| `/api/coordinator/weekly-reviews` | GET | Admin/Diretor/Coordenador | Lista os últimos 20 registros semanais. |
| `/api/coordinator/weekly-reviews` | POST | idem | Cria registro. Body: `{ weekStartDate, projectId?, notes, decisions?, participants? }`. |

## Configurações (Admin)

| Rota | Método | Descrição |
|---|---|---|
| `/api/users` | GET | Lista usuários. |
| `/api/users` | POST | Cria usuário. Body: `{ name, email, password, role }`. |
| `/api/users/[userId]` | PATCH | Atualiza usuário. Body: `{ name?, role?, active?, password? }`. |
| `/api/settings/board-mappings` | GET | Lista boards do Monday mapeados. |
| `/api/settings/board-mappings` | POST | Mapeia um novo board. Body: `{ mondayBoardId }` — busca o nome no Monday automaticamente. |
| `/api/settings/board-mappings/[mappingId]` | PATCH | Ativa/pausa a sincronização de um board. Body: `{ active: boolean }`. |

## Validação

Todos os bodies são validados com **Zod** (`src/modules/*/dto.ts`). Erros de validação retornam `400` com os detalhes do Zod.
