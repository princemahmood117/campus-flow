import { prisma } from "../../config/prisma.js";
import { Prisma, LoginStatus } from "../../generated/prisma/client.js";

interface LogInput {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string;
}

export const AuditService = {
  // Never throws, since auditing must not break the main request
  async log(input: LogInput) {
    try {
      await prisma.auditLog.create({
        data: {
          userId: input.userId ?? null,
          action: input.action,
          entity: input.entity,
          entityId: input.entityId ?? null,
          metadata: input.metadata,
          ipAddress: input.ipAddress,
        },
      });
    } catch (e) {
      console.error("Audit log failed:", e);
    }
  },

  async recordLogin(input: {
    userId?: string | null;
    email: string;
    status: LoginStatus;
    reason?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    try {
      await prisma.loginHistory.create({
        data: {
          userId: input.userId ?? null,
          email: input.email,
          status: input.status,
          reason: input.reason,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        },
      });
    } catch (e) {
      console.error("Login history failed:", e);
    }
  },

  async list(q: { page: number; limit: number; entity?: string; userId?: string }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(q.entity ? { entity: q.entity } : {}),
      ...(q.userId ? { userId: q.userId } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { user: { select: { id: true, firstName: true, lastName: true, role: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);
    return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } };
  },

  async listLogins(q: { page: number; limit: number; status?: LoginStatus }) {
    const where: Prisma.LoginHistoryWhereInput = q.status ? { status: q.status } : {};
    const [items, total] = await Promise.all([
      prisma.loginHistory.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.loginHistory.count({ where }),
    ]);
    return { items, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } };
  },
};