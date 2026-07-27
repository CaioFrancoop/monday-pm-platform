import { Paperclip } from "lucide-react";
import { formatDateTime } from "@/lib/dates";

export type ProjectAttachment = {
  id: string;
  fileName: string;
  url: string;
  size: number;
  createdAt: Date;
  uploadedBy: { name: string };
  observation: { title: string } | null;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FilesTab({ attachments }: { attachments: ProjectAttachment[] }) {
  if (attachments.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhum arquivo enviado ainda. Anexos são enviados a partir das Observações.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {attachments.map((attachment) => (
        <a
          key={attachment.id}
          href={attachment.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-accent"
        >
          <Paperclip className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{attachment.fileName}</p>
            <p className="text-xs text-muted-foreground">
              {attachment.observation ? `${attachment.observation.title} · ` : ""}
              {attachment.uploadedBy.name} · {formatDateTime(attachment.createdAt)} ·{" "}
              {formatSize(attachment.size)}
            </p>
          </div>
        </a>
      ))}
    </div>
  );
}
