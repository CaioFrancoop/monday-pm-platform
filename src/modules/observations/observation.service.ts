import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { canEditProjectResources, type AuthUser } from "@/lib/rbac";
import { isProjectMember } from "@/modules/projects/project.repository";
import * as repo from "@/modules/observations/observation.repository";
import type {
  CreateChecklistItemInput,
  CreateCommentInput,
  CreateObservationInput,
  UpdateObservationInput,
} from "@/modules/observations/dto";
import { prisma } from "@/lib/db";

async function assertCanEditProject(projectId: string, user: AuthUser): Promise<void> {
  const isMember = await isProjectMember(projectId, user.id);
  if (!canEditProjectResources(user.role, isMember)) {
    throw new ForbiddenError();
  }
}

async function logHistory(params: {
  projectId: string;
  action: "OBSERVATION_ADDED" | "OBSERVATION_EDITED" | "COMMENT_ADDED" | "FILE_UPLOADED";
  actorId: string;
  description: string;
}) {
  await prisma.historyLog.create({
    data: {
      entityType: "PROJECT",
      entityId: params.projectId,
      action: params.action,
      actorId: params.actorId,
      description: params.description,
    },
  });
}

export function listStages() {
  return repo.findStages();
}

/**
 * Leitura: quem chega até aqui já passou pela checagem de visibilidade do
 * projeto na página (getProjectOverview) — não há restrição adicional.
 */
export function listObservations(projectId: string) {
  return repo.findObservationsByProject(projectId);
}

export function listObservationsByProjects(projectIds: string[]) {
  if (projectIds.length === 0) return Promise.resolve([]);
  return repo.findObservationsByProjects(projectIds);
}

export function listAttachments(projectId: string) {
  return repo.findAttachmentsByProject(projectId);
}

export async function createObservation(
  projectId: string,
  input: CreateObservationInput,
  user: AuthUser,
) {
  await assertCanEditProject(projectId, user);

  const observation = await repo.createObservation({
    projectId,
    stageId: input.stageId,
    title: input.title,
    content: input.content,
    authorId: user.id,
  });

  await logHistory({
    projectId,
    action: "OBSERVATION_ADDED",
    actorId: user.id,
    description: `Observação "${observation.title}" adicionada.`,
  });

  return observation;
}

export async function updateObservation(
  observationId: string,
  input: UpdateObservationInput,
  user: AuthUser,
) {
  const observation = await repo.findObservationById(observationId);
  if (!observation) throw new NotFoundError();

  await assertCanEditProject(observation.projectId, user);
  await repo.updateObservationContent(observationId, input, user.id);

  await logHistory({
    projectId: observation.projectId,
    action: "OBSERVATION_EDITED",
    actorId: user.id,
    description: `Observação "${observation.title}" editada.`,
  });
}

export async function addComment(observationId: string, input: CreateCommentInput, user: AuthUser) {
  const observation = await repo.findObservationById(observationId);
  if (!observation) throw new NotFoundError();

  await assertCanEditProject(observation.projectId, user);
  const comment = await repo.createComment(observationId, user.id, input.content);

  await logHistory({
    projectId: observation.projectId,
    action: "COMMENT_ADDED",
    actorId: user.id,
    description: `Novo comentário em "${observation.title}".`,
  });

  return comment;
}

export async function addChecklistItem(
  observationId: string,
  input: CreateChecklistItemInput,
  user: AuthUser,
) {
  const observation = await repo.findObservationById(observationId);
  if (!observation) throw new NotFoundError();

  await assertCanEditProject(observation.projectId, user);
  return repo.createChecklistItem(observationId, input.label);
}

export async function toggleChecklistItem(
  observationId: string,
  itemId: string,
  done: boolean,
  user: AuthUser,
) {
  const observation = await repo.findObservationById(observationId);
  if (!observation) throw new NotFoundError();

  await assertCanEditProject(observation.projectId, user);
  return repo.toggleChecklistItem(itemId, done);
}

export async function addAttachment(
  observationId: string,
  file: { fileName: string; url: string; mimeType: string; size: number },
  user: AuthUser,
) {
  const observation = await repo.findObservationById(observationId);
  if (!observation) throw new NotFoundError();

  await assertCanEditProject(observation.projectId, user);
  const attachment = await repo.createAttachment({
    entityType: "OBSERVATION",
    observationId,
    fileName: file.fileName,
    url: file.url,
    mimeType: file.mimeType,
    size: file.size,
    uploadedById: user.id,
  });

  await logHistory({
    projectId: observation.projectId,
    action: "FILE_UPLOADED",
    actorId: user.id,
    description: `Arquivo "${file.fileName}" enviado em "${observation.title}".`,
  });

  return attachment;
}
