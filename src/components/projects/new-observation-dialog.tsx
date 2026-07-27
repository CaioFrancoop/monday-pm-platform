"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ObservationStage } from "@/components/projects/observation-types";

export function NewObservationDialog({
  projectId,
  projects,
  stages,
  onCreated,
}: {
  /** Projeto fixo (uso dentro da página do próprio projeto). */
  projectId?: string;
  /** Lista de projetos para escolher (uso na aba global de Observações). */
  projects?: { id: string; name: string }[];
  stages: ObservationStage[];
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(projectId ?? projects?.[0]?.id ?? "");
  const [stageId, setStageId] = useState(stages[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetProjectId = projectId ?? selectedProjectId;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const response = await fetch(`/api/projects/${targetProjectId}/observations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stageId, title, content }),
    });

    setSubmitting(false);

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error ?? "Falha ao criar observação.");
      return;
    }

    setTitle("");
    setContent("");
    setOpen(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <Plus />
            Nova observação
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova observação</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!projectId && projects && (
            <div className="space-y-2">
              <Label htmlFor="obs-project">Projeto</Label>
              <Select
                items={projects.map((project) => ({ value: project.id, label: project.name }))}
                value={selectedProjectId}
                onValueChange={(value) => setSelectedProjectId(value ?? "")}
              >
                <SelectTrigger id="obs-project" className="w-full">
                  <SelectValue placeholder="Selecione o projeto" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="obs-stage">Etapa</Label>
            <Select
              items={stages.map((stage) => ({ value: stage.id, label: stage.name }))}
              value={stageId}
              onValueChange={(value) => setStageId(value ?? "")}
            >
              <SelectTrigger id="obs-stage" className="w-full">
                <SelectValue placeholder="Selecione a etapa" />
              </SelectTrigger>
              <SelectContent>
                {stages.map((stage) => (
                  <SelectItem key={stage.id} value={stage.id}>
                    {stage.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="obs-title">Título</Label>
            <Input
              id="obs-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="obs-content">Conteúdo</Label>
            <Textarea
              id="obs-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              required
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting || !stageId || !targetProjectId}>
              {isSubmitting ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
