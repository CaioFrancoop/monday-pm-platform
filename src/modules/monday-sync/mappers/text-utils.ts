const COMBINING_DIACRITICS = new RegExp("[\\u0300-\\u036f]", "g");

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_DIACRITICS, "")
    .toLowerCase()
    .trim();
}

const DONE_KEYWORDS = [
  "concluido",
  "concluida",
  "feito",
  "finalizado",
  "completo",
  "completed",
  "done",
  "pronto",
  "entregue",
];

export function isDoneStatusText(statusText: string | null): boolean {
  if (!statusText) return false;
  const normalized = normalizeText(statusText);
  return DONE_KEYWORDS.some((keyword) => normalized.includes(keyword));
}

const START_DATE_TITLE_PATTERN = /inicio|comeco|start/i;
const DUE_DATE_TITLE_PATTERN = /entrega|fim|termino|prazo|due|deadline|conclusao/i;

export function classifyDateColumnTitle(
  title: string,
): "start" | "due" | "unknown" {
  const normalized = normalizeText(title);
  if (START_DATE_TITLE_PATTERN.test(normalized)) return "start";
  if (DUE_DATE_TITLE_PATTERN.test(normalized)) return "due";
  return "unknown";
}
