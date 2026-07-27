import { prisma } from "@/lib/db";
import { ForbiddenError } from "@/lib/errors";
import { canManageSettings, type AuthUser } from "@/lib/rbac";
import { fetchBoardInfo, findBoardIdByName } from "@/modules/monday-sync/board-fetcher";
import { cleanBoardName, derivePhaseBoardName } from "@/modules/monday-sync/board-name";

function assertCanManageSettings(actor: AuthUser): void {
  if (!canManageSettings(actor.role)) throw new ForbiddenError();
}

export function listBoardMappings(actor: AuthUser) {
  assertCanManageSettings(actor);
  return prisma.mondayBoardMapping.findMany({ orderBy: { boardName: "asc" } });
}

export async function addBoardMapping(mondayBoardId: string, actor: AuthUser) {
  assertCanManageSettings(actor);

  const existing = await prisma.mondayBoardMapping.findUnique({ where: { mondayBoardId } });
  if (existing) throw new Error("Este board já está mapeado.");

  const info = await fetchBoardInfo(mondayBoardId);
  if (!info) throw new Error("Board não encontrado no Monday. Confira o ID e o token de API.");

  const phaseBoardName = derivePhaseBoardName(info.name);
  const phaseBoardId = phaseBoardName ? await findBoardIdByName(phaseBoardName) : null;

  return prisma.mondayBoardMapping.create({
    data: {
      mondayBoardId: info.id,
      boardName: cleanBoardName(info.name),
      active: true,
      phaseBoardId,
    },
  });
}

export async function setBoardMappingActive(id: string, active: boolean, actor: AuthUser) {
  assertCanManageSettings(actor);
  return prisma.mondayBoardMapping.update({ where: { id }, data: { active } });
}
