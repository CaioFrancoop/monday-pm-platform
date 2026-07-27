"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "all";

const HEALTH_OPTIONS = [
  { value: "RED", label: "Atrasado" },
  { value: "YELLOW", label: "Em risco" },
  { value: "GREEN", label: "No prazo" },
];

export function ProjectFilters({
  clients,
  managers,
}: {
  clients: { id: string; name: string }[];
  managers: { id: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === ALL) params.delete(key);
    else params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <Select
        items={[
          { value: ALL, label: "Todos os clientes" },
          ...clients.map((client) => ({ value: client.id, label: client.name })),
        ]}
        value={searchParams.get("clientId") ?? ALL}
        onValueChange={(value) => updateParam("clientId", value ?? ALL)}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Cliente" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os clientes</SelectItem>
          {clients.map((client) => (
            <SelectItem key={client.id} value={client.id}>
              {client.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={[
          { value: ALL, label: "Todos os gerentes" },
          ...managers.map((manager) => ({ value: manager.id, label: manager.name })),
        ]}
        value={searchParams.get("managerId") ?? ALL}
        onValueChange={(value) => updateParam("managerId", value ?? ALL)}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Gerente" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os gerentes</SelectItem>
          {managers.map((manager) => (
            <SelectItem key={manager.id} value={manager.id}>
              {manager.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={[{ value: ALL, label: "Todas as saúdes" }, ...HEALTH_OPTIONS]}
        value={searchParams.get("health") ?? ALL}
        onValueChange={(value) => updateParam("health", value ?? ALL)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Saúde" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todas as saúdes</SelectItem>
          {HEALTH_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        type="date"
        className="w-40"
        value={searchParams.get("dueBefore") ?? ""}
        onChange={(e) => updateParam("dueBefore", e.target.value)}
        title="Prazo até"
      />
    </div>
  );
}
