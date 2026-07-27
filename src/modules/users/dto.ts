import { z } from "zod";
import { UserRole } from "@/generated/prisma/enums";

const roleEnum = z.enum([
  UserRole.ADMINISTRADOR,
  UserRole.DIRETOR,
  UserRole.COORDENADOR,
  UserRole.GERENTE_PROJETOS,
  UserRole.CONSULTOR,
]);

export const createUserSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  email: z.string().email("E-mail inválido"),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres"),
  role: roleEnum,
});

export const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: roleEnum.optional(),
  active: z.boolean().optional(),
  password: z.string().min(8).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
