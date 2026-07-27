import { z } from "zod";

export const createObservationSchema = z.object({
  stageId: z.string().min(1),
  title: z.string().min(1, "Título é obrigatório").max(200),
  content: z.string().min(1, "Conteúdo é obrigatório"),
});

export const updateObservationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1),
});

export const createCommentSchema = z.object({
  content: z.string().min(1, "Comentário não pode ser vazio"),
});

export const createChecklistItemSchema = z.object({
  label: z.string().min(1, "Descrição é obrigatória").max(300),
});

export const toggleChecklistItemSchema = z.object({
  done: z.boolean(),
});

export type CreateObservationInput = z.infer<typeof createObservationSchema>;
export type UpdateObservationInput = z.infer<typeof updateObservationSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreateChecklistItemInput = z.infer<typeof createChecklistItemSchema>;
