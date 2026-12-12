import { z } from "zod";

const id = z.string().min(1);

export const sectionTimetableSchema = z.object({ query: z.object({ sectionId: id }) });

export const saveSlotSchema = z.object({
  body: z.object({
    sectionId: id,
    subjectId: id,
    periodId: id,
    day: z.number().int().min(0).max(6),
    roomId: id.nullable().optional(),
  }),
});

export type SaveSlotInput = z.infer<typeof saveSlotSchema>["body"];