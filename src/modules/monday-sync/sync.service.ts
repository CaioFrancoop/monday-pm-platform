import { HistoryAction, ProjectMemberRole, type SyncTrigger } from "@/generated/prisma/enums";
import type { MondayBoardMappingModel } from "@/generated/prisma/models";
import { prisma } from "@/lib/db";
import {
  fetchBoardInfo,
  fetchBoardPhaseMap,
  fetchBoardWithAllItems,
  findBoardIdByName,
  type PhaseMap,
} from "@/modules/monday-sync/board-fetcher";
import { extractItemFields } from "@/modules/monday-sync/mappers/item-mapper";
import type { MondayItem, MondaySubitem } from "@/modules/monday-sync/types";
import { resolveMondayUserEmails } from "@/modules/monday-sync/user-resolver";
import { computeProjectAggregates } from "@/modules/monday-sync/project-aggregates";
import { cleanBoardName, derivePhaseBoardName } from "@/modules/monday-sync/board-name";

type RunSyncParams = {
  triggeredBy: SyncTrigger;
  triggeredById?: string;
};

type BoardSyncError = { boardId: string; boardName: string; message: string };

type BoardSyncResult = { itemsCreated: number; itemsUpdated: number; itemsSkipped: number };

export async function runSync({ triggeredBy, triggeredById }: RunSyncParams) {
  const syncLog = await prisma.syncLog.create({
    data: { triggeredBy, triggeredById, status: "SUCCESS" },
  });

  const errors: BoardSyncError[] = [];
  let boardsSynced = 0;
  let itemsCreated = 0;
  let itemsUpdated = 0;
  let itemsSkipped = 0;

  await ensureBoardMappingsFromEnv();

  const mappings = await prisma.mondayBoardMapping.findMany({ where: { active: true } });

  for (const mapping of mappings) {
    try {
      const result = await syncBoard(mapping);
      boardsSynced += 1;
      itemsCreated += result.itemsCreated;
      itemsUpdated += result.itemsUpdated;
      itemsSkipped += result.itemsSkipped;
    } catch (error) {
      errors.push({
        boardId: mapping.mondayBoardId,
        boardName: mapping.boardName,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const status = errors.length === 0 ? "SUCCESS" : boardsSynced === 0 ? "FAILED" : "PARTIAL";

  const finished = await prisma.syncLog.update({
    where: { id: syncLog.id },
    data: {
      finishedAt: new Date(),
      status,
      boardsSynced,
      itemsCreated,
      itemsUpdated,
      itemsSkipped,
      errors: errors.length > 0 ? errors : undefined,
    },
  });

  await prisma.historyLog.create({
    data: {
      entityType: "SYSTEM",
      entityId: "sync",
      action: HistoryAction.SYNC,
      actorId: triggeredById,
      description: describeSyncResult(status, boardsSynced, itemsCreated, itemsUpdated),
      metadata: { syncLogId: syncLog.id, errors },
    },
  });

  return finished;
}

function describeSyncResult(
  status: string,
  boardsSynced: number,
  itemsCreated: number,
  itemsUpdated: number,
): string {
  const outcome =
    status === "SUCCESS" ? "concluída" : status === "PARTIAL" ? "concluída com falhas parciais" : "falhou";
  return `Sincronização ${outcome}: ${boardsSynced} board(s), ${itemsCreated} item(ns) criado(s), ${itemsUpdated} atualizado(s).`;
}

/**
 * Bootstrap: enquanto a tela de Configurações (Fase 4) não existe, os boards
 * a sincronizar são informados via MONDAY_BOARD_IDS (separados por vírgula).
 * Uma vez criado o MondayBoardMapping, ele pode ser editado/desativado
 * diretamente no banco ou, futuramente, pela UI de Configurações.
 */
async function ensureBoardMappingsFromEnv(): Promise<void> {
  const raw = process.env.MONDAY_BOARD_IDS;
  if (!raw) return;

  const boardIds = raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  for (const boardId of boardIds) {
    const existing = await prisma.mondayBoardMapping.findUnique({
      where: { mondayBoardId: boardId },
    });
    if (existing) continue;

    const info = await fetchBoardInfo(boardId);
    if (!info) continue;

    const phaseBoardName = derivePhaseBoardName(info.name);
    const phaseBoardId = phaseBoardName ? await findBoardIdByName(phaseBoardName) : null;

    await prisma.mondayBoardMapping.create({
      data: {
        mondayBoardId: info.id,
        boardName: cleanBoardName(info.name),
        active: true,
        phaseBoardId,
      },
    });
  }
}

async function syncBoard(mapping: MondayBoardMappingModel): Promise<BoardSyncResult> {
  const board = await fetchBoardWithAllItems(mapping.mondayBoardId);
  if (!board) {
    throw new Error("Board não encontrado no Monday (pode ter sido excluído ou arquivado).");
  }

  const projectName = cleanBoardName(board.name);

  const project = await prisma.project.upsert({
    where: { boardMappingId: mapping.id },
    update: { name: projectName, lastSyncedAt: new Date() },
    create: {
      name: projectName,
      mondayBoardId: board.id,
      boardMappingId: mapping.id,
      lastSyncedAt: new Date(),
    },
  });

  const allRawItems = board.items.flatMap((item) => [item, ...(item.subitems ?? [])]);
  const assigneePersonIds = allRawItems
    .map((item) => extractItemFields(item).assigneePersonId)
    .filter((id): id is string => Boolean(id));
  const emailByPersonId = await resolveMondayUserEmails(assigneePersonIds);

  const phaseMap = mapping.phaseBoardId ? await fetchBoardPhaseMap(mapping.phaseBoardId) : null;

  let itemsCreated = 0;
  let itemsUpdated = 0;
  let itemsSkipped = 0;

  for (const rawItem of board.items) {
    const outcome = await upsertItem({
      raw: rawItem,
      projectId: project.id,
      isSubitem: false,
      parentItemId: null,
      emailByPersonId,
      phaseMap,
    });
    if (outcome === "created") itemsCreated++;
    else if (outcome === "updated") itemsUpdated++;
    else itemsSkipped++;

    for (const rawSubitem of rawItem.subitems ?? []) {
      const subOutcome = await upsertSubitem({
        raw: rawSubitem,
        projectId: project.id,
        parentMondayItemId: rawItem.id,
        emailByPersonId,
      });
      if (subOutcome === "created") itemsCreated++;
      else if (subOutcome === "updated") itemsUpdated++;
      else itemsSkipped++;
    }
  }

  await syncBoardOwners(project.id, board.owners);

  const items = await prisma.item.findMany({
    where: { projectId: project.id, isSubitem: false },
    select: { dueDate: true, startDate: true, completedAt: true },
  });
  const aggregates = computeProjectAggregates(items);

  await prisma.project.update({
    where: { id: project.id },
    data: {
      health: aggregates.health,
      percentComplete: aggregates.percentComplete,
      plannedStartDate: aggregates.plannedStartDate,
      plannedEndDate: aggregates.plannedEndDate,
      currentEstimatedEndDate: aggregates.plannedEndDate,
    },
  });

  if (itemsCreated > 0 || itemsUpdated > 0) {
    await prisma.historyLog.create({
      data: {
        entityType: "PROJECT",
        entityId: project.id,
        action: HistoryAction.SYNC,
        description: `Sincronizado com o Monday: ${itemsCreated} item(ns) criado(s), ${itemsUpdated} atualizado(s).`,
      },
    });
  }

  return { itemsCreated, itemsUpdated, itemsSkipped };
}

async function findUserIdByPersonId(
  personId: string | null,
  emailByPersonId: Map<string, string>,
): Promise<string | undefined> {
  if (!personId) return undefined;
  const email = emailByPersonId.get(personId);
  if (!email) return undefined;
  const user = await prisma.user.findUnique({ where: { email } });
  return user?.id;
}

async function upsertItem(args: {
  raw: MondayItem;
  projectId: string;
  isSubitem: boolean;
  parentItemId: string | null;
  emailByPersonId: Map<string, string>;
  phaseMap?: PhaseMap | null;
}): Promise<"created" | "updated" | "skipped"> {
  const { raw, projectId, isSubitem, emailByPersonId, phaseMap } = args;
  const fields = extractItemFields(raw);
  const assigneeId = await findUserIdByPersonId(fields.assigneePersonId, emailByPersonId);
  const phase = phaseMap?.get(raw.id);

  const existing = await prisma.item.findUnique({ where: { mondayItemId: raw.id } });

  const itemRecord = await prisma.item.upsert({
    where: { mondayItemId: raw.id },
    update: {
      name: raw.name,
      status: fields.status,
      assigneeId,
      startDate: fields.startDate,
      dueDate: fields.dueDate,
      completedAt: fields.completedAt,
      groupName: raw.group?.title,
      phaseLabel: phase?.label,
      phaseOrder: phase?.order,
      mondayLastActivityAt: new Date(raw.updated_at),
    },
    create: {
      projectId,
      mondayItemId: raw.id,
      name: raw.name,
      status: fields.status,
      assigneeId,
      startDate: fields.startDate,
      dueDate: fields.dueDate,
      completedAt: fields.completedAt,
      groupName: raw.group?.title,
      phaseLabel: phase?.label,
      phaseOrder: phase?.order,
      isSubitem,
      mondayLastActivityAt: new Date(raw.updated_at),
    },
  });

  await upsertColumnValues(itemRecord.id, fields.columnValues);
  await upsertUpdates(itemRecord.id, raw.updates);

  return existing ? "updated" : "created";
}

async function upsertSubitem(args: {
  raw: MondaySubitem;
  projectId: string;
  parentMondayItemId: string;
  emailByPersonId: Map<string, string>;
}): Promise<"created" | "updated" | "skipped"> {
  const { raw, projectId, parentMondayItemId, emailByPersonId } = args;
  const fields = extractItemFields(raw);
  const assigneeId = await findUserIdByPersonId(fields.assigneePersonId, emailByPersonId);

  const parent = await prisma.item.findUnique({ where: { mondayItemId: parentMondayItemId } });
  if (!parent) return "skipped";

  const existing = await prisma.item.findUnique({ where: { mondayItemId: raw.id } });

  const itemRecord = await prisma.item.upsert({
    where: { mondayItemId: raw.id },
    update: {
      name: raw.name,
      status: fields.status,
      assigneeId,
      startDate: fields.startDate,
      dueDate: fields.dueDate,
      completedAt: fields.completedAt,
      mondayLastActivityAt: new Date(raw.updated_at),
    },
    create: {
      projectId,
      mondayItemId: raw.id,
      name: raw.name,
      status: fields.status,
      assigneeId,
      startDate: fields.startDate,
      dueDate: fields.dueDate,
      completedAt: fields.completedAt,
      isSubitem: true,
      parentItemId: parent.id,
      mondayLastActivityAt: new Date(raw.updated_at),
    },
  });

  await upsertColumnValues(itemRecord.id, fields.columnValues);
  await upsertUpdates(itemRecord.id, raw.updates);

  return existing ? "updated" : "created";
}

async function upsertColumnValues(
  itemId: string,
  columnValues: ReturnType<typeof extractItemFields>["columnValues"],
) {
  for (const cv of columnValues) {
    await prisma.columnValue.upsert({
      where: { itemId_columnId: { itemId, columnId: cv.columnId } },
      update: {
        columnTitle: cv.columnTitle,
        columnType: cv.columnType,
        valueText: cv.valueText,
        valueJson: cv.valueJson === null ? undefined : (cv.valueJson as object),
      },
      create: {
        itemId,
        columnId: cv.columnId,
        columnTitle: cv.columnTitle,
        columnType: cv.columnType,
        valueText: cv.valueText,
        valueJson: cv.valueJson === null ? undefined : (cv.valueJson as object),
      },
    });
  }
}

async function upsertUpdates(itemId: string, updates: MondayItem["updates"]) {
  for (const update of updates) {
    await prisma.mondayUpdate.upsert({
      where: { mondayUpdateId: update.id },
      update: { body: update.body, authorName: update.creator?.name },
      create: {
        itemId,
        mondayUpdateId: update.id,
        body: update.body,
        authorName: update.creator?.name,
        mondayCreatedAt: new Date(update.created_at),
      },
    });
  }
}

async function syncBoardOwners(
  projectId: string,
  owners: { id: string; name: string; email: string }[],
) {
  // Nunca sobrescreve um gerente já definido (manualmente ou por sync
  // anterior) — evita reintroduzir o "dono" genérico do board do Monday por
  // cima de uma atribuição manual feita em Configurações/pelo Coordenador.
  const existingManager = await prisma.projectMember.findFirst({
    where: { projectId, roleOnProject: ProjectMemberRole.GERENTE },
  });
  if (existingManager) return;

  for (const owner of owners) {
    const user = await prisma.user.findUnique({ where: { email: owner.email.toLowerCase() } });
    if (!user) continue;

    await prisma.projectMember.upsert({
      where: {
        projectId_userId_roleOnProject: {
          projectId,
          userId: user.id,
          roleOnProject: ProjectMemberRole.GERENTE,
        },
      },
      update: {},
      create: {
        projectId,
        userId: user.id,
        roleOnProject: ProjectMemberRole.GERENTE,
        mondaySourceId: owner.id,
      },
    });
  }
}
