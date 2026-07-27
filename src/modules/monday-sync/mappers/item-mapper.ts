import type { MondayColumnValue, MondaySubitem } from "@/modules/monday-sync/types";
import { classifyDateColumnTitle, isDoneStatusText } from "@/modules/monday-sync/mappers/text-utils";

export type ExtractedColumnValue = {
  columnId: string;
  columnTitle: string;
  columnType: string;
  valueText: string | null;
  valueJson: unknown;
};

export type ExtractedItemFields = {
  status: string | null;
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
  assigneePersonId: string | null;
  columnValues: ExtractedColumnValue[];
};

function parseColumnJson(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseDateOnly(dateText: string | undefined | null): Date | null {
  if (!dateText) return null;
  const parsed = new Date(`${dateText}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Coluna "timeline" (intervalo de datas) do Monday: value JSON {from,to} ou texto "YYYY-MM-DD - YYYY-MM-DD". */
function parseTimelineRange(cv: MondayColumnValue): { from: Date | null; to: Date | null } {
  const jsonRange = parseColumnJson(cv.value) as { from?: string; to?: string } | null;
  if (jsonRange?.from || jsonRange?.to) {
    return { from: parseDateOnly(jsonRange.from), to: parseDateOnly(jsonRange.to) };
  }

  const [fromText, toText] = (cv.text ?? "").split(" - ").map((part) => part.trim());
  return { from: parseDateOnly(fromText), to: parseDateOnly(toText) };
}

/**
 * Extrai status, datas e responsável de um item do Monday a partir dos
 * column_values, classificando colunas de data pelo título (heurística —
 * ajustável depois via MondayBoardMapping.columnMappings na Fase 4).
 */
export function extractItemFields(item: MondaySubitem): ExtractedItemFields {
  const columnValues: ExtractedColumnValue[] = item.column_values.map((cv) => ({
    columnId: cv.id,
    columnTitle: cv.column?.title ?? cv.id,
    columnType: cv.column?.type ?? cv.type,
    valueText: cv.text,
    valueJson: parseColumnJson(cv.value),
  }));

  const status = extractStatus(item.column_values);
  const { startDate, dueDate } = extractDates(item.column_values);
  const assigneePersonId = extractAssigneePersonId(item.column_values);
  const completedAt = isDoneStatusText(status) ? new Date(item.updated_at) : null;

  return { status, startDate, dueDate, completedAt, assigneePersonId, columnValues };
}

function extractStatus(columnValues: MondayColumnValue[]): string | null {
  const statusColumn = columnValues.find(
    (cv) => cv.column?.type === "status" || cv.column?.type === "color",
  );
  return statusColumn?.text ?? null;
}

function extractDates(columnValues: MondayColumnValue[]): {
  startDate: Date | null;
  dueDate: Date | null;
} {
  let startDate: Date | null = null;
  let dueDate: Date | null = null;
  const unclassifiedDates: Date[] = [];

  for (const cv of columnValues) {
    if (cv.column?.type === "date") {
      const date = parseDateOnly(cv.text);
      if (!date) continue;

      const classification = classifyDateColumnTitle(cv.column.title);
      if (classification === "start") {
        if (!startDate) startDate = date;
      } else if (classification === "due") {
        if (!dueDate) dueDate = date;
      } else {
        unclassifiedDates.push(date);
      }
    }

    // "timeline" = coluna de intervalo de datas do Monday (ex.: "Prazo Planejado").
    if (cv.column?.type === "timeline") {
      const { from, to } = parseTimelineRange(cv);
      if (from && !startDate) startDate = from;
      if (to && !dueDate) dueDate = to;
    }
  }

  if (unclassifiedDates.length > 0) {
    unclassifiedDates.sort((a, b) => a.getTime() - b.getTime());
    if (!dueDate) dueDate = unclassifiedDates[unclassifiedDates.length - 1];
    if (!startDate && unclassifiedDates.length > 1) startDate = unclassifiedDates[0];
  }

  return { startDate, dueDate };
}

function extractAssigneePersonId(columnValues: MondayColumnValue[]): string | null {
  const peopleColumn = columnValues.find((cv) => cv.column?.type === "people");
  if (!peopleColumn) return null;

  const parsed = parseColumnJson(peopleColumn.value) as
    | { personsAndTeams?: { id: number; kind: string }[] }
    | null;

  const firstPerson = parsed?.personsAndTeams?.find((p) => p.kind === "person");
  return firstPerson ? String(firstPerson.id) : null;
}
