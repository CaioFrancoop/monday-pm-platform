import { PageHeader } from "@/components/layout/page-header";
import { ObservationsFeed } from "@/components/projects/observations-feed";
import { getCurrentUser } from "@/lib/current-user";
import { canEditProjectResources } from "@/lib/rbac";
import { listObservationsByProjects, listStages } from "@/modules/observations/observation.service";
import { listProjects } from "@/modules/projects/project.service";

export default async function ObservacoesPage() {
  const currentUser = await getCurrentUser();
  const projects = await listProjects(currentUser);

  const [stages, observations] = await Promise.all([
    listStages(),
    listObservationsByProjects(projects.map((project) => project.id)),
  ]);

  const editableProjects = projects.filter((project) =>
    canEditProjectResources(currentUser.role, project.isMember(currentUser.id)),
  );
  const canEditMap = Object.fromEntries(
    projects.map((project) => [
      project.id,
      canEditProjectResources(currentUser.role, project.isMember(currentUser.id)),
    ]),
  );

  return (
    <>
      <PageHeader
        title="Observações"
        description="Documentação por etapas — exclusiva do sistema, não sincronizada com o Monday. Crie uma observação e atribua a um projeto; ela também aparece na aba Observações daquele projeto."
      />

      <ObservationsFeed
        stages={stages}
        editableProjects={editableProjects.map((project) => ({ id: project.id, name: project.name }))}
        canEditMap={canEditMap}
        initialObservations={JSON.parse(JSON.stringify(observations))}
      />
    </>
  );
}
