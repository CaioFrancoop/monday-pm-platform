import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CalendarClock,
  FileText,
  FolderKanban,
  History,
  LayoutDashboard,
  NotebookPen,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { canAccessCoordinatorArea, canManageSettings, type Role } from "@/lib/rbac";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  isVisible?: (role: Role) => boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projetos", href: "/projetos", icon: FolderKanban },
  { label: "Indicadores", href: "/indicadores", icon: BarChart3 },
  { label: "Cronograma", href: "/cronograma", icon: CalendarClock },
  { label: "Observações", href: "/observacoes", icon: NotebookPen },
  { label: "Histórico", href: "/historico", icon: History },
  { label: "Relatórios", href: "/relatorios", icon: FileText },
  {
    label: "Área do Coordenador",
    href: "/coordenador",
    icon: ShieldCheck,
    isVisible: canAccessCoordinatorArea,
  },
  {
    label: "Configurações",
    href: "/configuracoes",
    icon: Settings,
    isVisible: canManageSettings,
  },
];
