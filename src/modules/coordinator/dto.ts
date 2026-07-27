import { z } from "zod";

export const createWeeklyReviewSchema = z.object({
  weekStartDate: z.string().min(1, "Data é obrigatória"),
  projectId: z.string().optional(),
  notes: z.string().min(1, "Descreva o acompanhamento da semana"),
  decisions: z.string().optional(),
  participants: z.string().optional(),
});

export type CreateWeeklyReviewInput = z.infer<typeof createWeeklyReviewSchema>;
