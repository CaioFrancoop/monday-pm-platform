const MONDAY_API_URL = "https://api.monday.com/v2";

export class MondayApiError extends Error {
  constructor(
    message: string,
    public readonly errors?: unknown,
  ) {
    super(message);
    this.name = "MondayApiError";
  }
}

type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

/**
 * Único ponto de acesso à API GraphQL do Monday.com. Nenhum outro módulo
 * deve chamar api.monday.com diretamente — sempre via este client.
 */
export async function mondayRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const token = process.env.MONDAY_API_TOKEN;
  if (!token) {
    throw new MondayApiError("MONDAY_API_TOKEN não está configurado.");
  }

  const response = await fetch(MONDAY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
      "API-Version": process.env.MONDAY_API_VERSION ?? "2024-10",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new MondayApiError(
      `Monday API respondeu ${response.status} ${response.statusText}`,
    );
  }

  const json = (await response.json()) as GraphQLResponse<T>;

  if (json.errors?.length) {
    throw new MondayApiError(
      json.errors.map((error) => error.message).join("; "),
      json.errors,
    );
  }

  if (!json.data) {
    throw new MondayApiError("Monday API retornou uma resposta vazia.");
  }

  return json.data;
}
