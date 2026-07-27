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
import { formatDate } from "@/lib/dates";

export type WeeklyReviewEntry = {
  id: string;
  weekStartDate: string;
  notes: string;
  decisions: string | null;
  participants: string | null;
  project: { name: string } | null;
  createdBy: { name: string };
};

export function WeeklyReviewPanel({
  initialReviews,
  projects,
}: {
  initialReviews: WeeklyReviewEntry[];
  projects: { id: string; name: string }[];
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [open, setOpen] = useState(false);
  const [weekStartDate, setWeekStartDate] = useState("");
  const [projectId, setProjectId] = useState<string>("none");
  const [notes, setNotes] = useState("");
  const [decisions, setDecisions] = useState("");
  const [participants, setParticipants] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);

  async function refresh() {
    const response = await fetch("/api/coordinator/weekly-reviews");
    if (response.ok) setReviews(await response.json());
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    const response = await fetch("/api/coordinator/weekly-reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        weekStartDate,
        projectId: projectId === "none" ? undefined : projectId,
        notes,
        decisions,
        participants,
      }),
    });
    setSubmitting(false);

    if (response.ok) {
      setOpen(false);
      setWeekStartDate("");
      setNotes("");
      setDecisions("");
      setParticipants("");
      await refresh();
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button size="sm">
                <Plus />
                Novo registro semanal
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Weekly Review</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="week-date">Semana de</Label>
                  <Input
                    id="week-date"
                    type="date"
                    value={weekStartDate}
                    onChange={(e) => setWeekStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="week-project">Projeto (opcional)</Label>
                  <Select
                    items={[
                      { value: "none", label: "Geral" },
                      ...projects.map((project) => ({ value: project.id, label: project.name })),
                    ]}
                    value={projectId}
                    onValueChange={(value) => setProjectId(value ?? "none")}
                  >
                    <SelectTrigger id="week-project" className="w-full">
                      <SelectValue placeholder="Geral" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Geral</SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="week-notes">Acompanhamento / feedback</Label>
                <Textarea
                  id="week-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="week-decisions">Decisões tomadas</Label>
                <Textarea
                  id="week-decisions"
                  value={decisions}
                  onChange={(e) => setDecisions(e.target.value)}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="week-participants">Participantes</Label>
                <Input
                  id="week-participants"
                  value={participants}
                  onChange={(e) => setParticipants(e.target.value)}
                  placeholder="Nomes separados por vírgula"
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Salvando..." : "Salvar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {reviews.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhum registro semanal ainda.
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div key={review.id} className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  Semana de {formatDate(new Date(review.weekStartDate))}
                  {review.project && ` · ${review.project.name}`}
                </p>
                <span className="text-xs text-muted-foreground">{review.createdBy.name}</span>
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{review.notes}</p>
              {review.decisions && (
                <p className="mt-2 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Decisões: </span>
                  {review.decisions}
                </p>
              )}
              {review.participants && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Participantes: {review.participants}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
