"use client";

import { Paperclip, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/dates";
import type { ObservationDetail } from "@/components/projects/observation-types";

export function ObservationCard({
  observation,
  canEdit,
  onChanged,
}: {
  observation: ObservationDetail;
  canEdit: boolean;
  onChanged: () => void;
}) {
  const [isEditOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(observation.title);
  const [editContent, setEditContent] = useState(observation.content);
  const [isSavingEdit, setSavingEdit] = useState(false);

  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [newComment, setNewComment] = useState("");
  const [isBusy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    setSavingEdit(true);
    const response = await fetch(`/api/observations/${observation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle, content: editContent }),
    });
    setSavingEdit(false);
    if (response.ok) {
      setEditOpen(false);
      onChanged();
    }
  }

  async function toggleChecklist(itemId: string, done: boolean) {
    setBusy(true);
    await fetch(`/api/observations/${observation.id}/checklist/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    setBusy(false);
    onChanged();
  }

  async function addChecklistItem(event: React.FormEvent) {
    event.preventDefault();
    if (!newChecklistLabel.trim()) return;
    setBusy(true);
    await fetch(`/api/observations/${observation.id}/checklist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: newChecklistLabel }),
    });
    setNewChecklistLabel("");
    setBusy(false);
    onChanged();
  }

  async function addComment(event: React.FormEvent) {
    event.preventDefault();
    if (!newComment.trim()) return;
    setBusy(true);
    await fetch(`/api/observations/${observation.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: newComment }),
    });
    setNewComment("");
    setBusy(false);
    onChanged();
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const formData = new FormData();
    formData.append("file", file);
    await fetch(`/api/observations/${observation.id}/attachments`, {
      method: "POST",
      body: formData,
    });
    setBusy(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onChanged();
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {observation.project && (
            <Link
              href={`/projetos/${observation.project.id}`}
              className="mb-1 inline-block text-xs font-medium text-primary hover:underline"
            >
              {observation.project.name}
            </Link>
          )}
          <p className="font-medium">{observation.title}</p>
          <p className="text-xs text-muted-foreground">
            {observation.author.name} · {formatDateTime(new Date(observation.createdAt))}
            {observation._count.edits > 0 && ` · editado ${observation._count.edits}x`}
          </p>
        </div>
        {canEdit && (
          <Button variant="ghost" size="icon" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
          </Button>
        )}
      </div>

      <p className="mt-3 text-sm whitespace-pre-wrap text-foreground">{observation.content}</p>

      {observation.checklistItems.length > 0 || canEdit ? (
        <div className="mt-4 space-y-1.5">
          {observation.checklistItems.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={item.done}
                onCheckedChange={(checked) => toggleChecklist(item.id, checked === true)}
                disabled={!canEdit || isBusy}
              />
              <span className={item.done ? "text-muted-foreground line-through" : ""}>
                {item.label}
              </span>
            </label>
          ))}
          {canEdit && (
            <form onSubmit={addChecklistItem} className="flex items-center gap-2 pt-1">
              <Input
                value={newChecklistLabel}
                onChange={(e) => setNewChecklistLabel(e.target.value)}
                placeholder="Adicionar item ao checklist"
                className="h-8 text-sm"
              />
              <Button type="submit" size="sm" variant="outline" disabled={isBusy}>
                Adicionar
              </Button>
            </form>
          )}
        </div>
      ) : null}

      {observation.attachments.length > 0 && (
        <div className="mt-4 space-y-1">
          {observation.attachments.map((attachment) => (
            <a
              key={attachment.id}
              href={attachment.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-xs text-primary hover:underline"
            >
              <Paperclip className="size-3" />
              {attachment.fileName}
            </a>
          ))}
        </div>
      )}

      {canEdit && (
        <div className="mt-2">
          <input ref={fileInputRef} type="file" onChange={handleFileChange} className="hidden" id={`file-${observation.id}`} />
          <label
            htmlFor={`file-${observation.id}`}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
          >
            <Paperclip className="size-3" />
            Anexar arquivo
          </label>
        </div>
      )}

      <div className="mt-4 space-y-3 border-t pt-3">
        {observation.comments.map((comment) => (
          <div key={comment.id} className="text-sm">
            <p>{comment.content}</p>
            <p className="text-xs text-muted-foreground">
              {comment.author.name} · {formatDateTime(new Date(comment.createdAt))}
            </p>
          </div>
        ))}
        {canEdit && (
          <form onSubmit={addComment} className="flex items-center gap-2">
            <Input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Comentar..."
              className="h-8 text-sm"
            />
            <Button type="submit" size="icon" variant="outline" className="size-8 shrink-0" disabled={isBusy}>
              <Send className="size-3.5" />
            </Button>
          </form>
        )}
      </div>

      <Dialog open={isEditOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar observação</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveEdit} className="space-y-4">
            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={6}
              required
            />
            <DialogFooter>
              <Button type="submit" disabled={isSavingEdit}>
                {isSavingEdit ? "Salvando..." : "Salvar edição"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
