const SUBELEMENTOS_PREFIX_PATTERN = /^subelementos\s+de\s+/i;

/**
 * Nesta conta do Monday, cada projeto de cliente usa 2 boards emparelhados:
 * "Projeto - X" (fases/semanas, mas com colunas mirror vazias na API) e
 * "Subelementos de Projeto - X" (dados reais: status/responsável/prazo/horas).
 * Sincronizamos o board de Subelementos (dados reais) mas exibimos o nome
 * sem o prefixo, para não poluir a UI com "Subelementos de Projeto - X".
 */
export function cleanBoardName(rawName: string): string {
  return rawName.replace(SUBELEMENTOS_PREFIX_PATTERN, "").trim();
}

/**
 * Nome do board irmão de fases (ex.: "Projeto - Mellim") a partir do nome de
 * um board "Subelementos de X". Retorna null se o nome não seguir o padrão
 * (ou seja, não há um board de fases conhecido para procurar).
 */
export function derivePhaseBoardName(rawName: string): string | null {
  if (!SUBELEMENTOS_PREFIX_PATTERN.test(rawName)) return null;
  return cleanBoardName(rawName);
}
