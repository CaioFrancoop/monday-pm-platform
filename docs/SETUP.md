# Setup — Gestão de Projetos

## 1. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | Connection string **pooled** do Neon Postgres (usada em runtime pelo Prisma Client). |
| `DIRECT_URL` | Connection string **direta** do Neon (sem pooler), usada só pelo Prisma Migrate/CLI. |
| `NEXTAUTH_URL` | URL pública da aplicação (`http://localhost:3000` local, URL da Vercel em produção). |
| `NEXTAUTH_SECRET` | Segredo para assinar os tokens de sessão. Gere com `openssl rand -base64 32`. |
| `MONDAY_API_TOKEN` | Token pessoal da API do Monday.com (ver seção 3). |
| `MONDAY_API_VERSION` | Versão da API GraphQL do Monday (ex.: `2024-10`). |
| `MONDAY_BOARD_IDS` | *(opcional)* IDs de boards a mapear automaticamente no primeiro deploy, separados por vírgula. Depois de mapeado uma vez, o board pode ser gerenciado em **Configurações → Boards do Monday** (não precisa mais mexer nessa variável). |
| `CRON_SECRET` | Segredo para autorizar a rota `/api/cron/sync` chamada pela automação externa. Gere com `openssl rand -base64 32`. |
| `BLOB_READ_WRITE_TOKEN` | Token do Vercel Blob (anexos de observações) — gerado automaticamente ao criar um Blob Store na Vercel. |
| `NEXT_PUBLIC_APP_URL` | URL pública da aplicação, exposta ao client. |

### Criando o banco no Neon

1. Crie uma conta em [neon.tech](https://neon.tech) e um novo projeto Postgres.
2. Na aba **Connection Details**, copie a string com `-pooler` no host → `DATABASE_URL`.
3. Copie a string **sem** `-pooler` → `DIRECT_URL`.

## 2. Rodando localmente

```bash
pnpm install
pnpm exec prisma migrate dev --name init
pnpm dev
```

O comando `prisma migrate dev` também roda o seed automaticamente (configurado em `prisma.config.ts`), criando:
- As 4 etapas padrão de Observações (Diagnóstico, Coleta de Dados, Implementação, Finalização)
- Um usuário Administrador inicial (`admin@empresa.com` / `TrocarSenha123!` por padrão — troque via `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` no `.env` antes de rodar o seed, e troque a senha no primeiro login)

## 3. Conectando ao Monday.com e gerando o token

1. Acesse o Monday.com com uma conta que tenha permissão de leitura nos boards dos projetos.
2. Clique no seu avatar (canto inferior/superior esquerdo) → **Administração** (ou **Developers**, dependendo do plano).
3. Vá em **API** (ou acesse diretamente `https://<sua-conta>.monday.com/admin/integrations/api` ou o [Developer Center](https://developer.monday.com)).
4. Copie o **Token pessoal da API** (API v2 Token).
5. Cole em `MONDAY_API_TOKEN` no `.env`.
6. Mapeie os boards a sincronizar (cada board vira um Projeto — 1 board = 1 projeto, conforme a estrutura atual da conta) de uma das duas formas:
   - **Pela UI** (recomendado): logado como Administrador, vá em **Configurações → Boards do Monday → Adicionar board** e informe o ID do board (o número na URL do Monday, ex.: `https://sua-conta.monday.com/boards/1234567890` → `1234567890`). O nome é buscado automaticamente.
   - **Via variável de ambiente**: preencha `MONDAY_BOARD_IDS` com os IDs separados por vírgula — útil para o primeiro deploy, antes de existir um usuário Administrador logado.

> O token dá acesso de acordo com as permissões do usuário que o gerou. Recomenda-se criar um usuário de serviço/integração no Monday com acesso aos boards relevantes, em vez de usar o token de uma conta pessoal.

## 4. Deploy na Vercel

1. Importe o repositório na Vercel.
2. Configure todas as variáveis de ambiente da seção 1 em **Project Settings → Environment Variables**.
3. Crie um **Blob Store** em **Storage** na Vercel e copie o token para `BLOB_READ_WRITE_TOKEN`.
4. Deploy.

### Sincronização automática (10 em 10 minutos)

Enquanto o projeto estiver no plano **Hobby** (free), o Vercel Cron só executa 1x/dia — insuficiente para os 10 minutos pedidos. Por isso a sincronização roda via **GitHub Actions**, chamando a rota protegida `/api/cron/sync`:

- Workflow: [`.github/workflows/sync-cron.yml`](../.github/workflows/sync-cron.yml).
- Configure o secret `CRON_SECRET` e a variável `APP_URL` no GitHub (**Settings → Secrets and variables → Actions**) com os mesmos valores usados na Vercel.
- O GitHub só honra o agendamento em repositórios ativos; se o cron não disparar, use **Actions → Sincronização com o Monday.com → Run workflow** para rodar manualmente.

**Se/quando migrarem para o plano Vercel Pro**, é possível trocar para Vercel Cron nativo adicionando ao `vercel.json`:

```json
{
  "crons": [
    { "path": "/api/cron/sync", "schedule": "*/10 * * * *" }
  ]
}
```

Nesse caso, desative o workflow do GitHub Actions para não sincronizar em duplicidade.
