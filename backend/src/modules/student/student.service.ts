import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import { createLoginAccount, nextId, searchWhere, setUserActive, syncUser, type Tx } from "../common/people.js";
import type {
  CreateStudentInput,
  GraduateInput,
  GuardianItem,
  ListStudentsQuery,
  PromoteInput,
  TransferInput,
  UpdateStudentInput,
} from "./student.validation.js";

// const listInclude = {
//   academicYear: { select: { id: true, name: true } },
//   department: { select: { id: true, name: true } },
//   schoolClass: { select: { id: true, name: true } },
//   section: { select: { id: true, name: true } },
//   guardians: {
//     where: { isPrimary: true },
//     take: 1,
//     include: { guardian: { select: { firstName: true, lastName: true, phone: true } } },
//   },
// } satisfies Prisma.StudentInclude;


const listInclude = {
  academicYear: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  schoolClass: { select: { id: true, name: true } },
  section: { select: { id: true, name: true } },
  guardians: {
    where: { isPrimary: true },
    take: 1,
    include: { guardian: { select: { firstName: true, lastName: true, phone: true } } },
  },
} satisfies Prisma.StudentInclude;




// const detailInclude = {
//   academicYear: { select: { id: true, name: true } },
//   schoolClass: { select: { id: true, name: true } },
//   section: { select: { id: true, name: true } },
//   user: { select: { id: true, email: true, isActive: true } },
//   guardians: { include: { guardian: true }, orderBy: [{ isPrimary: "desc" }, { id: "asc" }] },
//   history: { orderBy: { createdAt: "desc" } },
// } satisfies Prisma.StudentInclude;


const detailInclude = {
  academicYear: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  schoolClass: { select: { id: true, name: true } },
  section: { select: { id: true, name: true } },
  user: { select: { id: true, email: true, isActive: true } },
  guardians: { include: { guardian: true }, orderBy: [{ isPrimary: "desc" }, { id: "asc" }] },
  history: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.StudentInclude;



const getOrFail = async (db: Tx, id: string) => {
  const student = await db.student.findUnique({ where: { id } });
  if (!student) throw ApiError.notFound("Student not found");
  return student;
};

const assertDepartment = async (db: Tx, departmentId?: string) => {
  if (!departmentId) return;
  const dept = await db.department.findUnique({ where: { id: departmentId }, select: { id: true } });
  if (!dept) throw ApiError.badRequest("Department not found");
};



const sectionLabel = async (db: Tx, sectionId: string | null) => {
  if (!sectionId) return null;
  const s = await db.section.findUnique({
    where: { id: sectionId },
    select: { name: true, schoolClass: { select: { name: true } } },
  });
  return s ? `${s.schoolClass.name} - ${s.name}` : null;
};

// Validates class/section, capacity and roll number. Returns the roll to use.
const resolvePlacement = async (
  db: Tx,
  classId: string,
  sectionId: string,
  rollNumber: number | undefined,
  excludeStudentId?: string
) => {
  const section = await db.section.findUnique({
    where: { id: sectionId },
    include: { schoolClass: { select: { name: true } } },
  });
  if (!section || section.classId !== classId) {
    throw ApiError.badRequest("The section does not belong to the selected class");
  }

  const others: Prisma.StudentWhereInput = excludeStudentId ? { id: { not: excludeStudentId } } : {};
  const label = `${section.schoolClass.name} - ${section.name}`;

  const occupied = await db.student.count({ where: { sectionId, ...others } });
  if (occupied >= section.capacity) throw ApiError.conflict(`${label} is full (capacity ${section.capacity})`);

  let roll = rollNumber;
  if (roll !== undefined) {
    const taken = await db.student.findFirst({ where: { sectionId, rollNumber: roll, ...others } });
    if (taken) throw ApiError.conflict(`Roll ${roll} is already taken in ${label}`);
  } else {
    const max = await db.student.aggregate({ where: { sectionId, ...others }, _max: { rollNumber: true } });
    roll = (max._max.rollNumber ?? 0) + 1;
  }

  return { label, roll };
};

const pruneOrphanGuardians = async (tx: Tx, guardianIds: string[]) => {
  for (const id of guardianIds) {
    const g = await tx.guardian.findUnique({
      where: { id },
      select: { userId: true, _count: { select: { students: true } } },
    });
    if (g && !g.userId && g._count.students === 0) await tx.guardian.delete({ where: { id } });
  }
};

// Replaces the student's guardian list. Siblings share a guardian when the email matches.
const syncGuardians = async (tx: Tx, studentId: string, items: GuardianItem[]) => {
  const primaryIndex = Math.max(0, items.findIndex((g) => g.isPrimary));
  const keep: string[] = [];

  for (const [i, g] of items.entries()) {
    const data = {
      firstName: g.firstName,
      lastName: g.lastName,
      phone: g.phone,
      email: g.email ?? null,
      occupation: g.occupation ?? null,
      address: g.address ?? null,
    };

    let guardianId: string;
    if (g.id) {
      const existing = await tx.guardian.findUnique({ where: { id: g.id }, select: { id: true } });
      if (!existing) throw ApiError.badRequest("Guardian not found");
      await tx.guardian.update({ where: { id: g.id }, data });
      guardianId = g.id;
    } else {
      const match = data.email ? await tx.guardian.findFirst({ where: { email: data.email } }) : null;
      guardianId = match ? match.id : (await tx.guardian.create({ data })).id;
    }

    if (keep.includes(guardianId)) continue;
    keep.push(guardianId);

    const isPrimary = i === primaryIndex;
    await tx.studentGuardian.upsert({
      where: { studentId_guardianId: { studentId, guardianId } },
      update: { relation: g.relation, isPrimary },
      create: { studentId, guardianId, relation: g.relation, isPrimary },
    });
  }

  const removed = await tx.studentGuardian.findMany({
    where: { studentId, guardianId: { notIn: keep } },
    select: { guardianId: true },
  });
  await tx.studentGuardian.deleteMany({ where: { studentId, guardianId: { notIn: keep } } });
  await pruneOrphanGuardians(tx, removed.map((r) => r.guardianId));

  // Guarantee a primary contact
  const primaries = await tx.studentGuardian.count({ where: { studentId, isPrimary: true } });
  if (primaries === 0) {
    const first = await tx.studentGuardian.findFirst({ where: { studentId } });
    if (first) await tx.studentGuardian.update({ where: { id: first.id }, data: { isPrimary: true } });
  }
};

export const StudentService = {
  async list(q: ListStudentsQuery) {
    // const where: Prisma.StudentWhereInput = {
    //   ...(q.classId ? { classId: q.classId } : {}),
    //   ...(q.sectionId ? { sectionId: q.sectionId } : {}),
    //   ...(q.status ? { status: q.status } : {}),
    //   ...(q.academicYearId ? { academicYearId: q.academicYearId } : {}),
    //   ...searchWhere(q.search, ["studentId", "phone", "email"]),
    // };

        const where: Prisma.StudentWhereInput = {
      ...(q.classId ? { classId: q.classId } : {}),
      ...(q.sectionId ? { sectionId: q.sectionId } : {}),
      ...(q.sectionName ? { section: { name: { equals: q.sectionName, mode: "insensitive" } } } : {}),
      ...(q.departmentId ? { departmentId: q.departmentId } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.academicYearId ? { academicYearId: q.academicYearId } : {}),
      ...searchWhere(q.search, ["studentId", "phone", "email"]),
    };



    const [items, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: listInclude,
        orderBy: [{ schoolClass: { level: "asc" } }, { section: { name: "asc" } }, { rollNumber: "asc" }, { firstName: "asc" }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.student.count({ where }),
    ]);

    return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } };
  },

  async getById(id: string) {
    const student = await prisma.student.findUnique({ where: { id }, include: detailInclude });
    if (!student) throw ApiError.notFound("Student not found");
    return student;
  },


  async create(input: CreateStudentInput, actor: Actor) {
    const year = await prisma.academicYear.findFirst({ where: { isCurrent: true } });
    if (!year) {
      throw ApiError.badRequest("Set a current academic year first (School Setup → Academic Years)");
    }

    const { guardians, account, classId, sectionId, rollNumber, ...personal } = input;

    const created = await prisma.$transaction(
      async (tx) => {
        await assertDepartment(tx, personal.departmentId);
        const { label, roll } = await resolvePlacement(tx, classId, sectionId, rollNumber);

        let userId: string | undefined;

        if (account) {
          userId = (await createLoginAccount(tx, personal, "STUDENT", account.password)).id;
        }

        const studentId = await nextId(tx, "STU", personal.admissionDate);
        const student = await tx.student.create({
          data: { ...personal, studentId, userId, academicYearId: year.id, classId, sectionId, rollNumber: roll },
        });

        await syncGuardians(tx, student.id, guardians);
        await tx.studentHistory.create({
          data: {
            studentId: student.id,
            type: "ADMISSION",
            toLabel: label,
            academicYearName: year.name,
            note: `Admitted with roll ${roll}`,
          },
        });
        return student;
      },
      { timeout: 20000 }
    );

    await logAction(actor, "CREATE", "Student", created.id, { studentId: created.studentId });
    return StudentService.getById(created.id);
  },


  async update(id: string, input: UpdateStudentInput, actor: Actor) {
    const { guardians, ...personal } = input;

    await prisma.$transaction(async (tx) => {

      const existing = await getOrFail(tx, id);
      await assertDepartment(tx, personal.departmentId);

      await tx.student.update({ where: { id }, data: personal });
      
      if (guardians) await syncGuardians(tx, id, guardians);
      if (existing.userId) await syncUser(tx, existing.userId, personal);
    });

    await logAction(actor, "UPDATE", "Student", id, { fields: Object.keys(input) });
    return StudentService.getById(id);
  },

  // Move within the school: change class, section and/or roll
  async transfer(id: string, input: TransferInput, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await getOrFail(tx, id);
      if (s.status !== "ACTIVE") throw ApiError.badRequest("Only active students can be transferred");

      const sameSection = s.sectionId === input.sectionId;
      if (sameSection && (input.rollNumber === undefined || input.rollNumber === s.rollNumber)) {
        throw ApiError.badRequest("The student is already in this class and section");
      }

      const from = await sectionLabel(tx, s.sectionId);
      const keepRoll = sameSection ? (s.rollNumber ?? undefined) : undefined;
      const { label, roll } = await resolvePlacement(
        tx,
        input.classId,
        input.sectionId,
        input.rollNumber ?? keepRoll,
        id
      );

      await tx.student.update({
        where: { id },
        data: { classId: input.classId, sectionId: input.sectionId, rollNumber: roll },
      });
      await tx.studentHistory.create({
        data: { studentId: id, type: "TRANSFER", fromLabel: from, toLabel: `${label} (roll ${roll})`, note: input.note },
      });
    });

    await logAction(actor, "TRANSFER", "Student", id, { to: input });
    return StudentService.getById(id);
  },

  // Bulk promote into a (usually new) academic year. Roll numbers are assigned in order.
  async promote(input: PromoteInput, actor: Actor) {
    const ids = [...new Set(input.studentIds)];

    const count = await prisma.$transaction(
      async (tx) => {
        const year = await tx.academicYear.findUnique({ where: { id: input.academicYearId } });
        if (!year) throw ApiError.badRequest("Academic year not found");

        const students = await tx.student.findMany({
          where: { id: { in: ids } },
          orderBy: [{ rollNumber: "asc" }, { firstName: "asc" }],
        });
        if (students.length !== ids.length) throw ApiError.badRequest("Some students were not found");

        const labels = new Map<string, string | null>();
        for (const s of students) {
          if (s.status !== "ACTIVE") {
            throw ApiError.badRequest(`${s.firstName} ${s.lastName} (${s.studentId}) is not an active student`);
          }
          const key = s.sectionId ?? "";
          if (!labels.has(key)) labels.set(key, await sectionLabel(tx, s.sectionId));

          const { label, roll } = await resolvePlacement(tx, input.toClassId, input.toSectionId, undefined, s.id);

          await tx.student.update({
            where: { id: s.id },
            data: { classId: input.toClassId, sectionId: input.toSectionId, rollNumber: roll, academicYearId: year.id },
          });
          await tx.studentHistory.create({
            data: {
              studentId: s.id,
              type: "PROMOTION",
              fromLabel: labels.get(key),
              toLabel: `${label} (roll ${roll})`,
              academicYearName: year.name,
            },
          });
        }
        return students.length;
      },
      { timeout: 60000 }
    );

    await logAction(actor, "PROMOTE", "Student", ids[0]!, { count, to: input });
    return { count };
  },

  async graduate(input: GraduateInput, actor: Actor) {
    const ids = [...new Set(input.studentIds)];

    const count = await prisma.$transaction(
      async (tx) => {
        const students = await tx.student.findMany({ where: { id: { in: ids } } });
        if (students.length !== ids.length) throw ApiError.badRequest("Some students were not found");

        for (const s of students) {
          if (s.status !== "ACTIVE") {
            throw ApiError.badRequest(`${s.firstName} ${s.lastName} (${s.studentId}) is not an active student`);
          }
          const from = await sectionLabel(tx, s.sectionId);
          await tx.student.update({
            where: { id: s.id },
            data: { status: "GRADUATED", sectionId: null, rollNumber: null },
          });
          if (s.userId) await setUserActive(tx, s.userId, false);
          await tx.studentHistory.create({
            data: { studentId: s.id, type: "GRADUATION", fromLabel: from, note: input.note },
          });
        }
        return students.length;
      },
      { timeout: 60000 }
    );

    await logAction(actor, "GRADUATE", "Student", ids[0]!, { count });
    return { count };
  },

  // Student leaves the school (transfer certificate)
  async leave(id: string, reason: string | null | undefined, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await getOrFail(tx, id);
      if (s.status !== "ACTIVE" && s.status !== "INACTIVE") {
        throw ApiError.badRequest("This student has already left or graduated");
      }
      const from = await sectionLabel(tx, s.sectionId);
      await tx.student.update({
        where: { id },
        data: { status: "TRANSFERRED_OUT", sectionId: null, rollNumber: null },
      });
      if (s.userId) await setUserActive(tx, s.userId, false);
      await tx.studentHistory.create({
        data: { studentId: id, type: "LEFT_SCHOOL", fromLabel: from, note: reason },
      });
    });

    await logAction(actor, "LEAVE_SCHOOL", "Student", id);
    return StudentService.getById(id);
  },

  async setStatus(id: string, isActive: boolean, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await getOrFail(tx, id);

      if (isActive && s.status !== "INACTIVE") throw ApiError.badRequest("Only inactive students can be reactivated");
      if (!isActive && s.status !== "ACTIVE") throw ApiError.badRequest("Only active students can be deactivated");

      await tx.student.update({ where: { id }, data: { status: isActive ? "ACTIVE" : "INACTIVE" } });
      if (s.userId) await setUserActive(tx, s.userId, isActive);
      await tx.studentHistory.create({
        data: { studentId: id, type: isActive ? "REACTIVATED" : "DEACTIVATED" },
      });
    });

    await logAction(actor, isActive ? "ACTIVATE" : "DEACTIVATE", "Student", id);
    return StudentService.getById(id);
  },

  async remove(id: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await getOrFail(tx, id);
      const links = await tx.studentGuardian.findMany({ where: { studentId: id }, select: { guardianId: true } });

      await tx.student.delete({ where: { id } });
      if (s.userId) await tx.user.delete({ where: { id: s.userId } });
      await pruneOrphanGuardians(tx, links.map((l) => l.guardianId));
    });

    await logAction(actor, "DELETE", "Student", id);
  },

  async createAccount(id: string, password: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await getOrFail(tx, id);
      if (s.userId) throw ApiError.conflict("This student already has a login account");
      const user = await createLoginAccount(tx, s, "STUDENT", password);
      await tx.student.update({ where: { id }, data: { userId: user.id } });
    });

    await logAction(actor, "CREATE_ACCOUNT", "Student", id);
    return StudentService.getById(id);
  },

  async createGuardianAccount(guardianId: string, password: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const g = await tx.guardian.findUnique({ where: { id: guardianId } });
      if (!g) throw ApiError.notFound("Guardian not found");
      if (g.userId) throw ApiError.conflict("This guardian already has a login account");
      const user = await createLoginAccount(tx, g, "PARENT", password);
      await tx.guardian.update({ where: { id: guardianId }, data: { userId: user.id } });
    });

    await logAction(actor, "CREATE_ACCOUNT", "Guardian", guardianId);
  },
};