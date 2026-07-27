import type { UserRole } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";

export function findAllUsers() {
  return prisma.user.findMany({ orderBy: { name: "asc" } });
}

export function createUserRecord(data: {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}) {
  return prisma.user.create({ data });
}

export function updateUserRecord(
  id: string,
  data: { name?: string; role?: UserRole; active?: boolean; passwordHash?: string },
) {
  return prisma.user.update({ where: { id }, data });
}

export function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}
