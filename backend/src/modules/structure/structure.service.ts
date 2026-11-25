import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import { createCrudService, type Delegate } from "../common/crud.service.js";
import type { ClassSubjectItem } from "./structure.validation.js";

export const ClassService = createCrudService({
  entity: "Class",
  delegate: prisma.schoolClass as unknown as Delegate,
  searchFields: ["name"],
  orderBy: [{ level: "asc" }, { name: "asc" }],
  include: {
    sections: { select: { id: true, name: true }, orderBy: { name: "asc" } },
    _count: { select: { subjects: true } },
  },
});

export const SectionService = createCrudService({
  entity: "Section",
  
  delegate: prisma.section as unknown as Delegate,
  
  searchFields: ["name"],

  filterFields: ["classId"],


  orderBy: [{ schoolClass: { level: "asc" } }, { name: "asc" }],

  include: {
    schoolClass: { select: { id: true, name: true } },
    room: { select: { id: true, name: true } },
    classTeacher: { select: { id: true, firstName: true, lastName: true } },
  },
});

const subjectInclude = { subject: { select: { id: true, name: true, code: true, type: true } } };

export const ClassSubjectService = {
  async list(classId: string) {
    const cls = await prisma.schoolClass.findUnique({ where: { id: classId } });
    if (!cls) throw ApiError.notFound("Class not found");

    return prisma.classSubject.findMany({
      where: { classId },
      include: subjectInclude,
      orderBy: { subject: { name: "asc" } },
    });
  },

  // Replaces the class's full subject list in one transaction
  async replace(classId: string, items: ClassSubjectItem[], actor: Actor) {
    const cls = await prisma.schoolClass.findUnique({ where: { id: classId } });
    if (!cls) throw ApiError.notFound("Class not found");

    const ids = items.map((i) => i.subjectId);
    if (new Set(ids).size !== ids.length) throw ApiError.badRequest("A subject was added twice");

    await prisma.$transaction([
      prisma.classSubject.deleteMany({ where: { classId, subjectId: { notIn: ids } } }),
      ...items.map((i) =>
        prisma.classSubject.upsert({
          where: { classId_subjectId: { classId, subjectId: i.subjectId } },
          update: { fullMarks: i.fullMarks, passMarks: i.passMarks, isOptional: i.isOptional },
          create: {
            classId,
            subjectId: i.subjectId,
            fullMarks: i.fullMarks,
            passMarks: i.passMarks,
            isOptional: i.isOptional,
          },
        })
      ),
    ]);

    await logAction(actor, "ASSIGN_SUBJECTS", "Class", classId, { subjectCount: items.length });
    return this.list(classId);
  },
};