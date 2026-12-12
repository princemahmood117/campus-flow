import { prisma } from "../../config/prisma.js";
import type { Prisma, Role } from "../../generated/prisma/client.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import type { SaveSlotInput } from "./timetable.validation.js";

const include = {
  subject: { select: { id: true, name: true } },
  room: { select: { id: true, name: true } },
  section: { select: { name: true, roomId: true, room: { select: { name: true } }, schoolClass: { select: { name: true } } } },
} satisfies Prisma.TimetableEntryInclude;

type Entry = Prisma.TimetableEntryGetPayload<{ include: typeof include }>;

const currentYear = async () => {
  const year = await prisma.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) throw ApiError.badRequest("Set a current academic year first");
  return year;
};

const pairKey = (p: { sectionId: string; subjectId: string }) => `${p.sectionId}:${p.subjectId}`;

// Teachers are always read from TeacherAssignment (its ids change on every save, so they are never stored).
// Inactive teachers and subjects removed from the class are ignored.
const teacherMap = async (sectionIds: string[]) => {
  const rows = await prisma.teacherAssignment.findMany({
    where: { sectionId: { in: sectionIds }, teacher: { isActive: true } },
    include: {
      teacher: { select: { id: true, firstName: true, lastName: true } },
      subject: { select: { name: true, classSubjects: { select: { classId: true } } } },
      section: { select: { classId: true } },
    },
  });
  return new Map(
    rows
      .filter((r) => r.subject.classSubjects.some((c) => c.classId === r.section.classId))
      .map((r) => [pairKey(r), { id: r.teacher.id, name: `${r.teacher.firstName} ${r.teacher.lastName}`, subjectId: r.subjectId, subjectName: r.subject.name }])
  );
};

const present = async (entries: Entry[]) => {
  const teachers = await teacherMap(entries.map((e) => e.sectionId));
  return entries.map((e) => ({
    id: e.id,
    day: e.day,
    periodId: e.periodId,
    subject: e.subject,
    roomId: e.roomId,
    roomName: e.room?.name ?? e.section.room?.name ?? null,
    sectionLabel: `${e.section.schoolClass.name} - ${e.section.name}`,
    teacherName: teachers.get(pairKey(e))?.name ?? null,
  }));
};

const frame = async () => {
  const [profile, periods] = await Promise.all([
    prisma.schoolProfile.findUnique({ where: { id: "default" } }),
    prisma.period.findMany({ orderBy: [{ sortOrder: "asc" }, { startTime: "asc" }] }),
  ]);
  return { workingDays: profile?.workingDays ?? [0, 1, 2, 3, 4], periods };
};

export const TimetableService = {
  async getBySection(sectionId: string) {
    const year = await currentYear();
    const [base, entries, teachers] = await Promise.all([
      frame(),
      prisma.timetableEntry.findMany({ where: { academicYearId: year.id, sectionId }, include }),
      teacherMap([sectionId]),
    ]);
    const options = [...teachers.values()].map((t) => ({ subjectId: t.subjectId, label: `${t.subjectName} (${t.name})` }));
    return { ...base, year: year.name, entries: await present(entries), options };
  },

  async getMine(userId: string, role: Role) {
    const year = await currentYear();
    let where: Prisma.TimetableEntryWhereInput | null = null;

    if (role === "STUDENT") {
      const student = await prisma.student.findUnique({ where: { userId } });
      if (student?.status === "ACTIVE" && student.sectionId) where = { sectionId: student.sectionId };
    } else if (role === "TEACHER") {
      const teacher = await prisma.teacher.findUnique({ where: { userId }, include: { assignments: true } });
      if (teacher?.isActive && teacher.assignments.length) {
        const sections = await teacherMap(teacher.assignments.map((a) => a.sectionId));
        const own = teacher.assignments.filter((a) => sections.get(pairKey(a))?.id === teacher.id);
        if (own.length) where = { OR: own.map((a) => ({ sectionId: a.sectionId, subjectId: a.subjectId })) };
      }
    }

    const entries = where ? await prisma.timetableEntry.findMany({ where: { ...where, academicYearId: year.id }, include }) : [];
    return { ...(await frame()), year: year.name, entries: await present(entries), options: [] };
  },

  async saveSlot(input: SaveSlotInput, actor: Actor) {
    const { sectionId, subjectId, periodId, day } = input;
    const roomId = input.roomId ?? null;
    const year = await currentYear();

    const [{ workingDays, periods }, section, teachers] = await Promise.all([
        
      frame(),
      prisma.section.findUnique({ where: { id: sectionId } }),
      teacherMap([sectionId]),
    ]);
    if (!section) throw ApiError.badRequest("Section not found");

    if (!workingDays.includes(day)) throw ApiError.badRequest("That day is not a school working day");

    const period = periods.find((p) => p.id === periodId);

    if (!period || period.isBreak) throw ApiError.badRequest("Choose a teaching period");

    const teacher = teachers.get(pairKey({ sectionId, subjectId }));

    if (!teacher) throw ApiError.badRequest("Assign an active teacher to this subject and section first");

    if (roomId && !(await prisma.room.findUnique({ where: { id: roomId } }))) throw ApiError.badRequest("Room not found");

    const others = await prisma.timetableEntry.findMany({
      where: { academicYearId: year.id, day, periodId, sectionId: { not: sectionId } },
      include,
    });

    const otherTeachers = await teacherMap(others.map((o) => o.sectionId));
    const room = roomId ?? section.roomId;

    for (const o of others) {

      const at = `${o.section.schoolClass.name} - ${o.section.name}`;
      if (otherTeachers.get(pairKey(o))?.id === teacher.id) throw ApiError.conflict(`${teacher.name} is already teaching ${at} in this period`);

      if (room && (o.roomId ?? o.section.roomId) === room) throw ApiError.conflict(`The room is already used by ${at} in this period`);
    }


    const entry = await prisma.timetableEntry.upsert({
      where: { academicYearId_sectionId_day_periodId: { academicYearId: year.id, sectionId, day, periodId } },
      update: { subjectId, roomId },
      create: { academicYearId: year.id, sectionId, day, periodId, subjectId, roomId },
    });
    await logAction(actor, "UPDATE", "Timetable", entry.id, { sectionId, day, periodId, subjectId });
    return entry;
  },


  async remove(id: string, actor: Actor) {
    await prisma.timetableEntry.delete({ where: { id } });
    await logAction(actor, "DELETE", "Timetable", id);
  },
};