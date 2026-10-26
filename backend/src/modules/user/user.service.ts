import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma.js";
import { Prisma, Role } from "../../generated/prisma/client.js";
import { ApiError } from "../../utils/ApiError.js";
import { AuditService } from "../audit/audit.service.js";
import { userPublicSelect } from "../auth/auth.service.js";
import type { CreateUserInput, ListUsersQuery, UpdateProfileInput, UpdateUserInput } from "./user.validation.js";

interface Actor {
  id: string;
  role: Role;
}

// Only a Super Admin may create, modify or promote to Super Admin
const assertCanManageRole = (actor: Actor, targetRole: Role) => {
  if (targetRole === Role.SUPER_ADMIN && actor.role !== Role.SUPER_ADMIN) {
    throw ApiError.forbidden("Only a Super Admin can manage Super Admin accounts");
  }
};

export const UserService = {
  async list(q: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {
      ...(q.role ? { role: q.role } : {}),
      ...(q.isActive !== undefined ? { isActive: q.isActive } : {}),
      ...(q.search
        ? {
            OR: [
              { firstName: { contains: q.search, mode: "insensitive" } },
              { lastName: { contains: q.search, mode: "insensitive" } },
              { email: { contains: q.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userPublicSelect,
        orderBy: { createdAt: "desc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } };
  },

  async getById(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: userPublicSelect });
    if (!user) throw ApiError.notFound("User not found");
    return user;
  },

  async create(input: CreateUserInput, actor: Actor, ipAddress?: string) {
    assertCanManageRole(actor, input.role);

    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw ApiError.conflict("An account with this email already exists");

    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 12),
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        role: input.role,
      },
      select: userPublicSelect,
    });

    await AuditService.log({
      userId: actor.id,
      action: "CREATE",
      entity: "User",
      entityId: user.id,
      metadata: { email: user.email, role: user.role },
      ipAddress,
    });
    return user;
  },

  async update(id: string, input: UpdateUserInput, actor: Actor, ipAddress?: string) {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw ApiError.notFound("User not found");

    assertCanManageRole(actor, target.role);
    if (input.role) {
      assertCanManageRole(actor, input.role);
      if (id === actor.id && input.role !== actor.role) {
        throw ApiError.badRequest("You cannot change your own role");
      }
    }

    const user = await prisma.user.update({ where: { id }, data: input, select: userPublicSelect });

    await AuditService.log({
      userId: actor.id,
      action: "UPDATE",
      entity: "User",
      entityId: id,
      metadata: { changes: input },
      ipAddress,
    });
    return user;
  },

  async setStatus(id: string, isActive: boolean, actor: Actor, ipAddress?: string) {
    if (id === actor.id) throw ApiError.badRequest("You cannot change your own status");

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw ApiError.notFound("User not found");
    assertCanManageRole(actor, target.role);

    const [user] = await prisma.$transaction([
      prisma.user.update({ where: { id }, data: { isActive }, select: userPublicSelect }),
      // Deactivation signs the user out everywhere
      ...(isActive
        ? []
        : [prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })]),
    ]);

    await AuditService.log({
      userId: actor.id,
      action: isActive ? "ACTIVATE" : "DEACTIVATE",
      entity: "User",
      entityId: id,
      ipAddress,
    });
    return user;
  },

  async updateProfile(userId: string, input: UpdateProfileInput, ipAddress?: string) {
    const user = await prisma.user.update({ where: { id: userId }, data: input, select: userPublicSelect });
    await AuditService.log({
      userId,
      action: "UPDATE_PROFILE",
      entity: "User",
      entityId: userId,
      ipAddress,
    });
    return user;
  },
};