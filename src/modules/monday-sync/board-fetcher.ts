import { mondayRequest } from "@/modules/monday-sync/monday-client";
import {
  GET_BOARD_INFO,
  GET_BOARD_ITEMS_FIRST_PAGE,
  GET_BOARD_PHASE_STRUCTURE_FIRST_PAGE,
  GET_NEXT_ITEMS_PAGE,
  GET_NEXT_PHASE_ITEMS_PAGE,
  LIST_BOARDS_BY_NAME,
} from "@/modules/monday-sync/queries/board-queries";
import type {
  MondayBoardInfo,
  MondayBoardWithItems,
  MondayItem,
} from "@/modules/monday-sync/types";

const PAGE_SIZE = 100;

export async function fetchBoardInfo(
  boardId: string,
): Promise<MondayBoardInfo | null> {
  const data = await mondayRequest<{ boards: MondayBoardInfo[] }>(
    GET_BOARD_INFO,
    { boardId: [boardId] },
  );
  return data.boards[0] ?? null;
}

export async function fetchBoardWithAllItems(
  boardId: string,
): Promise<MondayBoardWithItems | null> {
  const firstPage = await mondayRequest<{
    boards: {
      id: string;
      name: string;
      owners: MondayBoardWithItems["owners"];
      items_page: { cursor: string | null; items: MondayItem[] };
    }[];
  }>(GET_BOARD_ITEMS_FIRST_PAGE, { boardId: [boardId], limit: PAGE_SIZE });

  const board = firstPage.boards[0];
  if (!board) return null;

  const items = [...board.items_page.items];
  let cursor = board.items_page.cursor;

  while (cursor) {
    const nextPage = await mondayRequest<{
      next_items_page: { cursor: string | null; items: MondayItem[] };
    }>(GET_NEXT_ITEMS_PAGE, { cursor, limit: PAGE_SIZE });

    items.push(...nextPage.next_items_page.items);
    cursor = nextPage.next_items_page.cursor;
  }

  return {
    id: board.id,
    name: board.name,
    owners: board.owners,
    items,
  };
}

export async function findBoardIdByName(name: string): Promise<string | null> {
  const normalizedTarget = name.trim().toLowerCase();
  const data = await mondayRequest<{ boards: { id: string; name: string }[] }>(
    LIST_BOARDS_BY_NAME,
    { limit: 200 },
  );
  const match = data.boards.find((board) => board.name.trim().toLowerCase() === normalizedTarget);
  return match?.id ?? null;
}

export type PhaseInfo = { label: string; order: number };
/** Chave = mondayItemId do item no board de Subelementos (subitem nativo do board de fases). */
export type PhaseMap = Map<string, PhaseInfo>;

const NON_PHASE_GROUP_PATTERN = /time.?tracking/i;

type PhaseStructureItem = {
  group: { title: string } | null;
  subitems: { id: string }[];
};

/**
 * Lê a estrutura de fases (groups) de um board "Projeto - X". Cada item
 * desse board tem subitens nativos do Monday que são, na verdade, os itens
 * do board "Subelementos de Projeto - X" (mesmo ID) — é essa relação que
 * usamos para casar cada atividade real com sua fase, por ID (não por nome,
 * que não bate entre os dois boards).
 */
export async function fetchBoardPhaseMap(boardId: string): Promise<PhaseMap> {
  const map: PhaseMap = new Map();

  const firstPage = await mondayRequest<{
    boards: {
      groups: { id: string; title: string }[];
      items_page: { cursor: string | null; items: PhaseStructureItem[] };
    }[];
  }>(GET_BOARD_PHASE_STRUCTURE_FIRST_PAGE, { boardId: [boardId], limit: PAGE_SIZE });

  const board = firstPage.boards[0];
  if (!board) return map;

  const phaseGroups = board.groups.filter((group) => !NON_PHASE_GROUP_PATTERN.test(group.title));
  const groupOrder = new Map(phaseGroups.map((group, index) => [group.title, index]));

  const items = [...board.items_page.items];
  let cursor = board.items_page.cursor;

  while (cursor) {
    const nextPage = await mondayRequest<{
      next_items_page: { cursor: string | null; items: PhaseStructureItem[] };
    }>(GET_NEXT_PHASE_ITEMS_PAGE, { cursor, limit: PAGE_SIZE });

    items.push(...nextPage.next_items_page.items);
    cursor = nextPage.next_items_page.cursor;
  }

  for (const item of items) {
    const order = item.group ? groupOrder.get(item.group.title) : undefined;
    if (!item.group || order === undefined) continue;

    for (const subitem of item.subitems) {
      map.set(subitem.id, { label: item.group.title, order });
    }
  }

  return map;
}
