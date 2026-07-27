import { mondayRequest } from "@/modules/monday-sync/monday-client";
import { GET_USERS_BY_IDS } from "@/modules/monday-sync/queries/user-queries";

type MondayUser = { id: string; name: string; email: string };

/**
 * Resolve IDs de pessoas do Monday para e-mail, em lote, para permitir
 * casar responsáveis/gerentes com Users internos (User.email).
 */
export async function resolveMondayUserEmails(
  personIds: string[],
): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(personIds)].filter(Boolean);
  const emailById = new Map<string, string>();
  if (uniqueIds.length === 0) return emailById;

  const data = await mondayRequest<{ users: MondayUser[] }>(GET_USERS_BY_IDS, {
    ids: uniqueIds,
  });

  for (const user of data.users) {
    emailById.set(user.id, user.email.toLowerCase());
  }

  return emailById;
}
