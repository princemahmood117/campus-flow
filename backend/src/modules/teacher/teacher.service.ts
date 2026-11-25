import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import { createLoginAccount, nextId, searchWhere, setUserActive, syncUser, withSalary } from "../common/people.js";
import type {
  AssignmentItem,
  CreateTeacherInput,
  ListTeachersQuery,
  UpdateTeacherInput,
} from "./teacher.validation.js";

const listInclude = {
  department: { select: { id: true, name: true } },
  _count: { select: { assignments: true } },
} satisfies Prisma.TeacherInclude;

const sectionSelect = {
  id: true,
  name: true,
  schoolClass: { select: { id: true, name: true } },
} satisfies Prisma.SectionSelect;

const detailInclude = {
  department: { select: { id: true, name: true } },
  assignments: {
    include: {
      section: { select: sectionSelect },
      subject: { select: { id: true, name: true, code: true } },
    },
  },
  classSections: { select: sectionSelect },
} satisfies Prisma.TeacherInclude;

export const TeacherService = {
  async list(q: ListTeachersQuery) {
    const where: Prisma.TeacherWhereInput = {
      ...(q.departmentId ? { departmentId: q.departmentId } : {}),
      ...(q.isActive !== undefined ? { isActive: q.isActive } : {}),
      ...searchWhere(q.search, ["employeeId", "phone", "email"]),
    };
    const orderBy: Prisma.TeacherOrderByWithRelationInput[] = [{ firstName: "asc" }, { lastName: "asc" }];

    if (q.all) {
      const items = await prisma.teacher.findMany({ where, include: listInclude, orderBy });
      return { items: items.map(withSalary), meta: undefined };
    }

    const [items, total] = await Promise.all([
      prisma.teacher.findMany({
        where,
        include: listInclude,
        orderBy,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.teacher.count({ where }),
    ]);
    return {
      items: items.map(withSalary),
      meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
    };
  },

  async getById(id: string) {
    const teacher = await prisma.teacher.findUnique({ where: { id }, include: detailInclude });
    if (!teacher) throw ApiError.notFound("Teacher not found");
    return withSalary(teacher);
  },

  async create(input: CreateTeacherInput, actor: Actor) {
    const { account, ...data } = input;

    const teacher = await prisma.$transaction(async (tx) => {
      let userId: string | undefined;
      if (account) userId = (await createLoginAccount(tx, data, "TEACHER", account.password)).id;

      const employeeId = await nextId(tx, "TCH", data.joiningDate);
      return tx.teacher.create({ data: { ...data, employeeId, userId } });
    });

    await logAction(actor, "CREATE", "Teacher", teacher.id, { employeeId: teacher.employeeId });
    return TeacherService.getById(teacher.id);
  },

  async update(id: string, input: UpdateTeacherInput, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.teacher.findUnique({ where: { id } });
      if (!existing) throw ApiError.notFound("Teacher not found");
      await tx.teacher.update({ where: { id }, data: input });
      if (existing.userId) await syncUser(tx, existing.userId, input);
    });

    await logAction(actor, "UPDATE", "Teacher", id, { fields: Object.keys(input) });
    return TeacherService.getById(id);
  },

  async setStatus(id: string, isActive: boolean, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const t = await tx.teacher.findUnique({ where: { id } });
      if (!t) throw ApiError.notFound("Teacher not found");
      await tx.teacher.update({ where: { id }, data: { isActive } });
      if (t.userId) await setUserActive(tx, t.userId, isActive);
    });

    await logAction(actor, isActive ? "ACTIVATE" : "DEACTIVATE", "Teacher", id);
    return TeacherService.getById(id);
  },

  async remove(id: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const t = await tx.teacher.findUnique({ where: { id } });
      if (!t) throw ApiError.notFound("Teacher not found");
      await tx.teacher.delete({ where: { id } });
      if (t.userId) await tx.user.delete({ where: { id: t.userId } });
    });

    await logAction(actor, "DELETE", "Teacher", id);
  },

  async createAccount(id: string, password: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const t = await tx.teacher.findUnique({ where: { id } });
      if (!t) throw ApiError.notFound("Teacher not found");
      if (t.userId) throw ApiError.conflict("This teacher already has a login account");
      const user = await createLoginAccount(tx, t, "TEACHER", password);
      await tx.teacher.update({ where: { id }, data: { userId: user.id } });
    });

    await logAction(actor, "CREATE_ACCOUNT", "Teacher", id);
    return TeacherService.getById(id);
  },

  // Replaces all (section, subject) assignments of the teacher
  async replaceAssignments(id: string, items: AssignmentItem[], actor: Actor) {
    const teacher = await prisma.teacher.findUnique({ where: { id }, select: { id: true } });
    if (!teacher) throw ApiError.notFound("Teacher not found");

    const unique = [
      ...new Map(items.map((i): [string, AssignmentItem] => [`${i.sectionId}:${i.subjectId}`, i])).values(),
    ];

    if (unique.length > 0) {
      const sections = await prisma.section.findMany({
        where: { id: { in: unique.map((i) => i.sectionId) } },
        select: { id: true, classId: true, name: true, schoolClass: { select: { name: true } } },
      });
      const sectionMap = new Map(sections.map((s) => [s.id, s]));

      for (const i of unique) {
        if (!sectionMap.has(i.sectionId)) throw ApiError.badRequest("Section not found");
      }

      // The subject must be part of the section's class
      const offered = await prisma.classSubject.findMany({
        where: {
          OR: unique.map((i) => ({ classId: sectionMap.get(i.sectionId)!.classId, subjectId: i.subjectId })),
        },
        select: { classId: true, subjectId: true },
      });
      for (const i of unique) {
        const sec = sectionMap.get(i.sectionId)!;
        if (!offered.some((o) => o.classId === sec.classId && o.subjectId === i.subjectId)) {
          throw ApiError.badRequest(
            `A selected subject is not taught in ${sec.schoolClass.name}. Assign it on the Classes page first.`
          );
        }
      }

      // One teacher per subject per section
      const clash = await prisma.teacherAssignment.findFirst({
        where: {
          teacherId: { not: id },
          OR: unique.map((i) => ({ sectionId: i.sectionId, subjectId: i.subjectId })),
        },
        include: {
          teacher: { select: { firstName: true, lastName: true } },
          section: { select: { name: true, schoolClass: { select: { name: true } } } },
          subject: { select: { name: true } },
        },
      });
      if (clash) {
        throw ApiError.conflict(
          `${clash.section.schoolClass.name} - ${clash.section.name} / ${clash.subject.name} is already assigned to ${clash.teacher.firstName} ${clash.teacher.lastName}`
        );
      }
    }

    await prisma.$transaction([
      prisma.teacherAssignment.deleteMany({ where: { teacherId: id } }),
      prisma.teacherAssignment.createMany({
        data: unique.map((i) => ({ teacherId: id, sectionId: i.sectionId, subjectId: i.subjectId })),
      }),
    ]);

    await logAction(actor, "ASSIGN", "Teacher", id, { assignments: unique.length });
    return TeacherService.getById(id);
  },
};