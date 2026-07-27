"use client";

import { FolderKanban, Loader2, NotebookPen, Search, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import type { SearchResult } from "@/modules/search/search.service";

const DEBOUNCE_MS = 300;
const EMPTY_RESULTS: SearchResult = { projects: [], clients: [], observations: [] };

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult>(EMPTY_RESULTS);
  const [isOpen, setOpen] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length < 2) {
      setResults(EMPTY_RESULTS);
      setOpen(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const response = await fetch(`/api/search?q=${encodeURIComponent(value)}`);
      if (response.ok) {
        setResults(await response.json());
        setOpen(true);
      }
      setLoading(false);
    }, DEBOUNCE_MS);
  }

  const hasResults =
    results.projects.length > 0 || results.clients.length > 0 || results.observations.length > 0;

  return (
    <div ref={containerRef} className="relative max-w-md flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        placeholder="Buscar projeto, cliente, responsável, observações..."
        className="pl-9"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => query.trim().length >= 2 && setOpen(true)}
      />
      {isLoading && (
        <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}

      {isOpen && (
        <div className="absolute top-full left-0 z-50 mt-2 w-full rounded-lg border bg-popover p-2 shadow-lg">
          {!hasResults ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">Nenhum resultado.</p>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto">
              {results.projects.length > 0 && (
                <SearchGroup label="Projetos" icon={FolderKanban}>
                  {results.projects.map((project) => (
                    <SearchResultLink
                      key={project.id}
                      href={`/projetos/${project.id}`}
                      title={project.name}
                      subtitle={project.clientName}
                      onSelect={() => setOpen(false)}
                    />
                  ))}
                </SearchGroup>
              )}
              {results.clients.length > 0 && (
                <SearchGroup label="Clientes" icon={Users}>
                  {results.clients.map((client) => (
                    <div key={client.id} className="rounded-md px-2 py-1.5 text-sm">
                      {client.name}
                    </div>
                  ))}
                </SearchGroup>
              )}
              {results.observations.length > 0 && (
                <SearchGroup label="Observações" icon={NotebookPen}>
                  {results.observations.map((observation) => (
                    <SearchResultLink
                      key={observation.id}
                      href={`/projetos/${observation.projectId}`}
                      title={observation.title}
                      subtitle={observation.projectName}
                      onSelect={() => setOpen(false)}
                    />
                  ))}
                </SearchGroup>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SearchGroup({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon: typeof FolderKanban;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3" />
        {label}
      </p>
      {children}
    </div>
  );
}

function SearchResultLink({
  href,
  title,
  subtitle,
  onSelect,
}: {
  href: string;
  title: string;
  subtitle: string | null;
  onSelect: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onSelect}
      className="block rounded-md px-2 py-1.5 text-sm hover:bg-accent"
    >
      <span className="font-medium">{title}</span>
      {subtitle && <span className="ml-1.5 text-xs text-muted-foreground">{subtitle}</span>}
    </Link>
  );
}
