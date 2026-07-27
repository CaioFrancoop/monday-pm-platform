import bcrypt from "bcryptjs";
import { ForbiddenError } from "@/lib/errors";
import { canManageUsers, type AuthUser } from "@/lib/rbac";
import * as repo from "@/modules/users/user.repository";
import type { CreateUserInput, UpdateUserInput } from "@/modules/users/dto";

const SALT_ROUNDS = 10;

function assertCanManageUsers(actor: AuthUser): void {
  if (!canManageUsers(actor.role)) throw new ForbiddenError();
}

export function listUsers(actor: AuthUser) {
  assertCanManageUsers(actor);
  return repo.findAllUsers();
}

export async function createUser(input: CreateUserInput, actor: AuthUser) {
  assertCanManageUsers(actor);

  const existing = await repo.findUserByEmail(input.email);
  if (existing) throw new Error("Já existe um usuário com este e-mail.");

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  return repo.createUserRecord({
    name: input.name,
    email: input.email,
    passwordHash,
    role: input.role,
  });
}

export async function updateUser(id: string, input: UpdateUserInput, actor: AuthUser) {
  assertCanManageUsers(actor);

  const passwordHash = input.password ? await bcrypt.hash(input.password, SALT_ROUNDS) : undefined;

  return repo.updateUserRecord(id, {
    name: input.name,
    role: input.role,
    active: input.active,
    passwordHash,
  });
}
