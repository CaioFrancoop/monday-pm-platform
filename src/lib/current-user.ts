import { auth } from "@/lib/auth";
import type { Role } from "@/lib/rbac";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

/**
 * O proxy (middleware) já garante sessão em todas as rotas protegidas —
 * este helper só existe para centralizar o fallback que satisfaz o tipo
 * em Server Components/rotas que não conseguem expressar "nunca nulo".
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const session = await auth();
  return {
    id: session?.user.id ?? "",
    name: session?.user.name ?? "Usuário",
    email: session?.user.email ?? "",
    role: session?.user.role ?? "CONSULTOR",
  };
}
