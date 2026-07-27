import { redirect } from "next/navigation";
import { BoardMappingsPanel } from "@/components/settings/board-mappings-panel";
import { UsersPanel } from "@/components/settings/users-panel";
import { PageHeader } from "@/components/layout/page-header";
import { getCurrentUser } from "@/lib/current-user";
import { canManageSettings } from "@/lib/rbac";
import { listBoardMappings } from "@/modules/monday-sync/board-mapping.service";
import { listUsers } from "@/modules/users/user.service";

export default async function ConfiguracoesPage() {
  const currentUser = await getCurrentUser();
  if (!canManageSettings(currentUser.role)) {
    redirect("/dashboard");
  }

  const [users, boardMappings] = await Promise.all([
    listUsers(currentUser),
    listBoardMappings(currentUser),
  ]);

  return (
    <>
      <PageHeader
        title="Configurações"
        description="Mapeamento de boards do Monday, sincronização e usuários"
      />

      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">
            Boards do Monday
          </h2>
          <BoardMappingsPanel initialMappings={boardMappings} />
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">
            Sincronização automática
          </h2>
          <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            A sincronização roda a cada 10 minutos via GitHub Actions, chamando a rota{" "}
            <code>/api/cron/sync</code>. Para alterar o intervalo, edite{" "}
            <code>.github/workflows/sync-cron.yml</code>. Veja{" "}
            <code>docs/SETUP.md</code> para trocar para o Cron nativo da Vercel (plano Pro).
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">Usuários</h2>
          <UsersPanel initialUsers={users} />
        </section>
      </div>
    </>
  );
}
