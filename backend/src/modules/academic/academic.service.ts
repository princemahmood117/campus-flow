import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import { createCrudService, type Delegate } from "../common/crud.service.js";

const assertOrder = (start: unknown, end: unknown, label: string, allowSame: boolean) => {
  if (!start || !end) return;
  const s = new Date(start as string | Date).getTime();
  const e = new Date(end as string | Date).getTime();
  if (allowSame ? e < s : e <= s) {
    throw ApiError.badRequest(`${label}: end date must be ${allowSame ? "on or after" : "after"} the start date`);
  }
};

const yearService = createCrudService({
  entity: "AcademicYear",
  delegate: prisma.academicYear as unknown as Delegate,
  searchFields: ["name"],
  orderBy: { startDate: "desc" },
  include: { _count: { select: { sessions: true } } },
  beforeSave: async (d, existing) => {
    assertOrder(d.startDate ?? existing?.startDate, d.endDate ?? existing?.endDate, "Academic year", false);
  },
  beforeDelete: async (existing) => {
    if (existing.isCurrent) throw ApiError.badRequest("The current academic year cannot be deleted");
  },
});

export const AcademicYearService = {
  ...yearService,

  // Exactly one year can be current
  async setCurrent(id: string, actor: Actor) {
    const year = await prisma.academicYear.findUnique({ where: { id } });
    if (!year) throw ApiError.notFound("AcademicYear not found");

    await prisma.$transaction([
      prisma.academicYear.updateMany({ where: { isCurrent: true }, data: { isCurrent: false } }),
      prisma.academicYear.update({ where: { id }, data: { isCurrent: true } }),
    ]);
    await logAction(actor, "SET_CURRENT", "AcademicYear", id, { name: year.name });

    return prisma.academicYear.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { sessions: true } } },
    });
  },
};

export const SessionService = createCrudService({
  entity: "AcademicSession",
  delegate: prisma.academicSession as unknown as Delegate,
  filterFields: ["academicYearId"],
  orderBy: [{ startDate: "asc" }],
  include: { academicYear: { select: { id: true, name: true } } },
  beforeSave: async (d, existing) => {
    const start = d.startDate ?? existing?.startDate;
    const end = d.endDate ?? existing?.endDate;
    assertOrder(start, end, "Session", false);

    const yearId = d.academicYearId ?? existing?.academicYearId;
    const year = await prisma.academicYear.findUnique({ where: { id: yearId } });
    if (!year) throw ApiError.badRequest("Academic year not found");
    if (start && new Date(start) < year.startDate) throw ApiError.badRequest("Session starts before its academic year");
    if (end && new Date(end) > year.endDate) throw ApiError.badRequest("Session ends after its academic year");
  },
});

export const HolidayService = createCrudService({
  entity: "Holiday",
  delegate: prisma.holiday as unknown as Delegate,
  searchFields: ["title"],
  filterFields: ["type"],
  orderBy: { startDate: "desc" },
  beforeSave: async (d, existing) => {
    assertOrder(d.startDate ?? existing?.startDate, d.endDate ?? existing?.endDate, "Holiday", true);
  },
});