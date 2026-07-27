import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { ProjectMemberInfo } from "@/modules/projects/project.service";

const ROLE_LABEL: Record<ProjectMemberInfo["roleOnProject"], string> = {
  GERENTE: "Gerente",
  COORDENADOR: "Coordenador",
  CONSULTOR: "Consultor",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function TeamTab({ members }: { members: ProjectMemberInfo[] }) {
  if (members.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhum responsável casado com usuários internos ainda (o owner/responsável do
        Monday precisa ter um e-mail correspondente a um usuário cadastrado).
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member) => (
        <div key={`${member.userId}-${member.roleOnProject}`} className="flex items-center gap-3 rounded-xl border bg-card p-4">
          <Avatar className="size-10">
            <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
              {getInitials(member.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{member.name}</p>
            <p className="truncate text-xs text-muted-foreground">{member.email}</p>
            <Badge variant="secondary" className="mt-1 text-[10px]">
              {ROLE_LABEL[member.roleOnProject]}
            </Badge>
          </div>
        </div>
      ))}
    </div>
  );
}
