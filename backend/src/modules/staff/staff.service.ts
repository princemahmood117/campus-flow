import { prisma } from "../../config/prisma.js";
import type { Prisma, Role, StaffDesignation } from "../../generated/prisma/client.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";
import { createLoginAccount, nextId, searchWhere, setUserActive, syncUser, withSalary } from "../common/people.js";
import type { CreateStaffInput, ListStaffQuery, UpdateStaffInput } from "./staff.validation.js";

// Only these designations can have a login. Guards, cleaners and drivers cannot.
const ACCOUNT_ROLE: Partial<Record<StaffDesignation, Role>> = {
  RECEPTIONIST: "RECEPTIONIST",
  ACCOUNTANT: "ACCOUNTANT",
  LIBRARIAN: "LIBRARIAN",
};

const include = { department: { select: { id: true, name: true } } } satisfies Prisma.StaffInclude;

export const StaffService = {
  async list(q: ListStaffQuery) {
    const where: Prisma.StaffWhereInput = {
      ...(q.designation ? { designation: q.designation } : {}),
      ...(q.departmentId ? { departmentId: q.departmentId } : {}),
      ...(q.isActive !== undefined ? { isActive: q.isActive } : {}),
      ...searchWhere(q.search, ["employeeId", "phone", "email"]),
    };
    const orderBy: Prisma.StaffOrderByWithRelationInput[] = [{ firstName: "asc" }, { lastName: "asc" }];

    if (q.all) {
      const items = await prisma.staff.findMany({ where, include, orderBy });
      return { items: items.map(withSalary), meta: undefined };
    }

    const [items, total] = await Promise.all([
      prisma.staff.findMany({ where, include, orderBy, skip: (q.page - 1) * q.limit, take: q.limit }),
      prisma.staff.count({ where }),
    ]);
    return {
      items: items.map(withSalary),
      meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
    };
  },

  async getById(id: string) {
    const staff = await prisma.staff.findUnique({ where: { id }, include });
    if (!staff) throw ApiError.notFound("Staff member not found");
    return withSalary(staff);
  },

  async create(input: CreateStaffInput, actor: Actor) {
    const { account, ...data } = input;
    const role = ACCOUNT_ROLE[data.designation];
    if (account && !role) {
      throw ApiError.badRequest("Only receptionists, accountants and librarians can have a login account");
    }

    const staff = await prisma.$transaction(async (tx) => {
      let userId: string | undefined;
      if (account && role) userId = (await createLoginAccount(tx, data, role, account.password)).id;

      const employeeId = await nextId(tx, "STF", data.joiningDate);
      return tx.staff.create({ data: { ...data, employeeId, userId } });
    });

    await logAction(actor, "CREATE", "Staff", staff.id, { employeeId: staff.employeeId });
    return StaffService.getById(staff.id);
  },

  async update(id: string, input: UpdateStaffInput, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.staff.findUnique({ where: { id } });
      if (!existing) throw ApiError.notFound("Staff member not found");

      if (existing.userId && input.designation && ACCOUNT_ROLE[input.designation] !== ACCOUNT_ROLE[existing.designation]) {
        throw ApiError.badRequest("The designation cannot be changed while a login account exists");
      }

      await tx.staff.update({ where: { id }, data: input });
      if (existing.userId) await syncUser(tx, existing.userId, input);
    });

    await logAction(actor, "UPDATE", "Staff", id, { fields: Object.keys(input) });
    return StaffService.getById(id);
  },

  async setStatus(id: string, isActive: boolean, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await tx.staff.findUnique({ where: { id } });
      if (!s) throw ApiError.notFound("Staff member not found");
      await tx.staff.update({ where: { id }, data: { isActive } });
      if (s.userId) await setUserActive(tx, s.userId, isActive);
    });

    await logAction(actor, isActive ? "ACTIVATE" : "DEACTIVATE", "Staff", id);
    return StaffService.getById(id);
  },

  async remove(id: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await tx.staff.findUnique({ where: { id } });
      if (!s) throw ApiError.notFound("Staff member not found");
      await tx.staff.delete({ where: { id } });
      if (s.userId) await tx.user.delete({ where: { id: s.userId } });
    });

    await logAction(actor, "DELETE", "Staff", id);
  },

  async createAccount(id: string, password: string, actor: Actor) {
    await prisma.$transaction(async (tx) => {
      const s = await tx.staff.findUnique({ where: { id } });
      if (!s) throw ApiError.notFound("Staff member not found");
      if (s.userId) throw ApiError.conflict("This staff member already has a login account");

      const role = ACCOUNT_ROLE[s.designation];
      if (!role) throw ApiError.badRequest("This designation cannot have a login account");

      const user = await createLoginAccount(tx, s, role, password);
      await tx.staff.update({ where: { id }, data: { userId: user.id } });
    });

    await logAction(actor, "CREATE_ACCOUNT", "Staff", id);
    return StaffService.getById(id);
  },
};