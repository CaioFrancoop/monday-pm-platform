import { prisma } from "@/lib/db";

export function findStages() {
  return prisma.projectStage.findMany({ orderBy: { order: "asc" } });
}

export function findObservationsByProject(projectId: string) {
  return prisma.observation.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    include: {
      stage: true,
      author: true,
      checklistItems: { orderBy: { order: "asc" } },
      attachments: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      _count: { select: { edits: true } },
    },
  });
}

export function findObservationsByProjects(projectIds: string[]) {
  return prisma.observation.findMany({
    where: { projectId: { in: projectIds } },
    orderBy: { createdAt: "desc" },
    include: {
      stage: true,
      author: true,
      project: { select: { id: true, name: true } },
      checklistItems: { orderBy: { order: "asc" } },
      attachments: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      _count: { select: { edits: true } },
    },
  });
}

export function findObservationById(id: string) {
  return prisma.observation.findUnique({
    where: { id },
    include: { project: { select: { id: true } } },
  });
}

export function createObservation(data: {
  projectId: string;
  stageId: string;
  title: string;
  content: string;
  authorId: string;
}) {
  return prisma.observation.create({ data });
}

export async function updateObservationContent(
  id: string,
  data: { title?: string; content: string },
  editedById: string,
) {
  const current = await prisma.observation.findUniqueOrThrow({ where: { id } });

  return prisma.$transaction([
    prisma.observationEdit.create({
      data: { observationId: id, previousContent: current.content, editedById },
    }),
    prisma.observation.update({
      where: { id },
      data: { title: data.title ?? current.title, content: data.content },
    }),
  ]);
}

export function createComment(observationId: string, authorId: string, content: string) {
  return prisma.observationComment.create({ data: { observationId, authorId, content } });
}

export async function createChecklistItem(observationId: string, label: string) {
  const count = await prisma.checklistItem.count({ where: { observationId } });
  return prisma.checklistItem.create({ data: { observationId, label, order: count } });
}

export function toggleChecklistItem(id: string, done: boolean) {
  return prisma.checklistItem.update({ where: { id }, data: { done } });
}

export function findAttachmentsByProject(projectId: string) {
  return prisma.attachment.findMany({
    where: { OR: [{ projectId }, { observation: { projectId } }] },
    include: { uploadedBy: true, observation: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export function createAttachment(data: {
  entityType: "OBSERVATION" | "PROJECT";
  observationId?: string;
  projectId?: string;
  fileName: string;
  url: string;
  mimeType: string;
  size: number;
  uploadedById: string;
}) {
  return prisma.attachment.create({ data });
}
