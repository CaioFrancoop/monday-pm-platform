import { Timeline } from "@/components/history/timeline";
import { PageHeader } from "@/components/layout/page-header";
import { getCurrentUser } from "@/lib/current-user";
import { listGlobalHistory } from "@/modules/history/history.service";

export default async function HistoricoPage() {
  const currentUser = await getCurrentUser();
  const entries = await listGlobalHistory(currentUser);

  return (
    <>
      <PageHeader
        title="Histórico"
        description="Sincronizações, mudanças do Monday, observações, arquivos e logins"
      />
      <div className="rounded-xl border bg-card p-6">
        <Timeline entries={entries} />
      </div>
    </>
  );
}
