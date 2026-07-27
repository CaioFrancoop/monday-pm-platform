const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Diferença em dias entre duas datas (target - from), arredondada. Positivo = target no futuro. */
export function diffInDays(target: Date, from: Date = new Date()): number {
  return Math.round((target.getTime() - from.getTime()) / MS_PER_DAY);
}

export function formatDate(date: Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatDateTime(date: Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const MONTH_LABEL = new Intl.DateTimeFormat("pt-BR", { month: "short" });

/** Últimos N meses (mais antigo primeiro), cada um com o intervalo [start, end). */
export function lastNMonths(n: number): { label: string; start: Date; end: Date }[] {
  const now = new Date();
  const months: { label: string; start: Date; end: Date }[] = [];

  for (let i = n - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    months.push({ label: MONTH_LABEL.format(start), start, end });
  }

  return months;
}
