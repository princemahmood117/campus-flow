import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import { createCrudService, type Delegate } from "../common/crud.service.js";
import type { ProfileInput } from "./school.validation.js";

export const SchoolProfileService = {
  async get() {
    return prisma.schoolProfile.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default", name: "My School" },
    });
  },

  async update(input: ProfileInput, actor: Actor) {
    const data = { ...input, workingDays: [...new Set(input.workingDays)].sort((a, b) => a - b) };
    const profile = await prisma.schoolProfile.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data },
    });
    await logAction(actor, "UPDATE", "SchoolProfile", profile.id, {
      changes: JSON.parse(JSON.stringify(input)),
    });
    return profile;
  },
};

export const PeriodService = createCrudService({
  entity: "Period",
  delegate: prisma.period as unknown as Delegate,
  searchFields: ["name"],
  orderBy: [{ sortOrder: "asc" }, { startTime: "asc" }],
  beforeSave: async (d, existing) => {
    const start = d.startTime ?? existing?.startTime;
    const end = d.endTime ?? existing?.endTime;
    if (start && end && end <= start) throw ApiError.badRequest("End time must be after start time");
  },
});

export const RoomService = createCrudService({
  entity: "Room",
  delegate: prisma.room as unknown as Delegate,
  searchFields: ["name", "building"],
  filterFields: ["type"],
  orderBy: { name: "asc" },
});

export const GradeService = createCrudService({
  entity: "Grade",
  delegate: prisma.grade as unknown as Delegate,
  orderBy: { minMarks: "desc" },
  beforeSave: async (d, existing) => {
    const min = d.minMarks ?? existing?.minMarks;
    const max = d.maxMarks ?? existing?.maxMarks;
    if (min === undefined || max === undefined) return;
    if (min > max) throw ApiError.badRequest("Minimum marks cannot exceed maximum marks");

    const clash = await prisma.grade.findFirst({
      where: {
        ...(existing ? { id: { not: existing.id } } : {}),
        minMarks: { lte: max },
        maxMarks: { gte: min },
      },
    });
    if (clash) throw ApiError.conflict(`This range overlaps with grade ${clash.grade}`);
  },
});