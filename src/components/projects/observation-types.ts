export type ObservationStage = { id: string; name: string; order: number };

export type ObservationChecklistItem = { id: string; label: string; done: boolean };

export type ObservationAttachment = {
  id: string;
  fileName: string;
  url: string;
  createdAt: string;
};

export type ObservationComment = {
  id: string;
  content: string;
  createdAt: string;
  author: { name: string };
};

export type ObservationDetail = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  stage: ObservationStage;
  author: { name: string };
  checklistItems: ObservationChecklistItem[];
  attachments: ObservationAttachment[];
  comments: ObservationComment[];
  _count: { edits: number };
  project?: { id: string; name: string };
};
