export type CsvColumn<T> = { key: keyof T; label: string };

function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[";\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: CsvColumn<T>[]): string {
  const header = columns.map((column) => escapeCsvValue(column.label)).join(";");
  const lines = rows.map((row) => columns.map((column) => escapeCsvValue(row[column.key])).join(";"));
  return [header, ...lines].join("\n");
}
