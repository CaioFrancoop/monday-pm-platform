import { UserRole } from "@/generated/prisma/enums";

export type Role = UserRole;

/** Formato mínimo de usuário aceito pelas checagens de autorização dos services. */
export type AuthUser = { id: string; role: Role };

const ROLE_LABELS: Record<Role, string> = {
  ADMINISTRADOR: "Administrador",
  DIRETOR: "Diretor",
  COORDENADOR: "Coordenador",
  GERENTE_PROJETOS: "Gerente de Projetos",
  CONSULTOR: "Consultor",
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

/**
 * Perfis com visão ampla (leitura de todos os projetos), usados para
 * decidir visibilidade de menus e dashboards agregados.
 */
const BROAD_VISIBILITY_ROLES: Role[] = [
  UserRole.ADMINISTRADOR,
  UserRole.DIRETOR,
  UserRole.COORDENADOR,
];

export function hasBroadProjectVisibility(role: Role): boolean {
  return BROAD_VISIBILITY_ROLES.includes(role);
}

export function canAccessCoordinatorArea(role: Role): boolean {
  return (
    role === UserRole.ADMINISTRADOR ||
    role === UserRole.DIRETOR ||
    role === UserRole.COORDENADOR
  );
}

export function canManageSettings(role: Role): boolean {
  return role === UserRole.ADMINISTRADOR;
}

export function canManageUsers(role: Role): boolean {
  return role === UserRole.ADMINISTRADOR;
}

/**
 * Regras de edição operacional (projetos/observações) são resolvidas na
 * camada de serviço com base em ProjectMember — este helper cobre apenas
 * checagens de perfil que independem do projeto específico.
 * Ver os arquivos service.ts em src/modules para as checagens escopadas por projeto.
 */
export function isReadOnlyStrategicRole(role: Role): boolean {
  return role === UserRole.DIRETOR;
}

/**
 * Perfis que só devem visualizar os projetos em que atuam (via ProjectMember).
 * Os demais perfis têm visão ampla — ver hasBroadProjectVisibility.
 */
export function isScopedToOwnProjects(role: Role): boolean {
  return role === UserRole.GERENTE_PROJETOS || role === UserRole.CONSULTOR;
}

/**
 * Decide se o usuário pode editar recursos de um projeto (observações,
 * checklist, comentários, anexos). Admin/Coordenador podem editar qualquer
 * projeto; Diretor é somente leitura estratégica; Gerente/Consultor só
 * editam projetos em que são ProjectMember — a checagem de membership deve
 * ser feita pelo chamador (ver os arquivos service.ts em src/modules).
 */
export function canEditProjectResources(role: Role, isProjectMember: boolean): boolean {
  if (role === UserRole.ADMINISTRADOR || role === UserRole.COORDENADOR) return true;
  if (role === UserRole.DIRETOR) return false;
  return isProjectMember;
}
