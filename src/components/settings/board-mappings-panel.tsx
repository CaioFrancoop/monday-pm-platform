"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type BoardMapping = {
  id: string;
  mondayBoardId: string;
  boardName: string;
  active: boolean;
};

export function BoardMappingsPanel({ initialMappings }: { initialMappings: BoardMapping[] }) {
  const [mappings, setMappings] = useState(initialMappings);
  const [open, setOpen] = useState(false);
  const [boardId, setBoardId] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/settings/board-mappings");
    if (response.ok) setMappings(await response.json());
  }

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const response = await fetch("/api/settings/board-mappings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mondayBoardId: boardId }),
    });

    setSubmitting(false);

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error ?? "Falha ao adicionar board.");
      return;
    }

    setBoardId("");
    setOpen(false);
    await refresh();
  }

  async function toggleActive(id: string, active: boolean) {
    await fetch(`/api/settings/board-mappings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    await refresh();
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button size="sm">
                <Plus />
                Adicionar board
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar board do Monday</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="board-id">ID do board</Label>
                <Input
                  id="board-id"
                  value={boardId}
                  onChange={(e) => setBoardId(e.target.value)}
                  placeholder="Ex.: 1234567890"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  O ID aparece na URL do board no Monday: monday.com/boards/<strong>1234567890</strong>
                </p>
              </div>
              {error && <p className="text-sm text-danger">{error}</p>}
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Adicionando..." : "Adicionar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {mappings.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhum board mapeado ainda.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Board</TableHead>
                <TableHead>ID no Monday</TableHead>
                <TableHead>Ativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mappings.map((mapping) => (
                <TableRow key={mapping.id}>
                  <TableCell className="font-medium">{mapping.boardName}</TableCell>
                  <TableCell className="text-muted-foreground">{mapping.mondayBoardId}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={mapping.active}
                        onCheckedChange={(checked) => toggleActive(mapping.id, checked === true)}
                      />
                      <Badge variant={mapping.active ? "secondary" : "outline"}>
                        {mapping.active ? "Sincronizando" : "Pausado"}
                      </Badge>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
