import bcrypt from "bcryptjs";
import type { Prisma, Role } from "../../generated/prisma/client.js";
import { ApiError } from "../../utils/ApiError.js";

export type Tx = Prisma.TransactionClient;

// STU-2026-0001. The counter row is incremented atomically inside the transaction.
export const nextId = async (tx: Tx, prefix: string, date: Date, pad = 4) => {
  const key = `${prefix}-${date.getUTCFullYear()}`;
  const counter = await tx.idCounter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return `${key}-${String(counter.value).padStart(pad, "0")}`;
};

interface PersonContact {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
}

export const createLoginAccount = async (tx: Tx, person: PersonContact, role: Role, password: string) => {
  if (!person.email) throw ApiError.badRequest("An email address is required to create a login account");
  const email = person.email.toLowerCase();

  const exists = await tx.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) throw ApiError.conflict("A user account with this email already exists");

  return tx.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(password, 12),
      firstName: person.firstName,
      lastName: person.lastName,
      phone: person.phone ?? undefined,
      role,
    },
    select: { id: true },
  });
};

export const syncUser = async (
  tx: Tx,
  userId: string,
  p: { firstName?: string; lastName?: string; phone?: string | null }
) => {
  const data: Prisma.UserUpdateInput = {};
  if (p.firstName !== undefined) data.firstName = p.firstName;
  if (p.lastName !== undefined) data.lastName = p.lastName;
  if (p.phone !== undefined) data.phone = p.phone;
  if (Object.keys(data).length > 0) await tx.user.update({ where: { id: userId }, data });
};

export const setUserActive = async (tx: Tx, userId: string, isActive: boolean) => {
  await tx.user.update({ where: { id: userId }, data: { isActive } });
  if (!isActive) {
    // Deactivation signs the user out everywhere
    await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
};

// Every word of the search must match one of the fields: "rahim ahm" finds Rahim Ahmed
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const searchWhere = (search: string | undefined, extraFields: string[] = []): any => {
  const terms = (search ?? "").split(/\s+/).filter(Boolean);
  if (terms.length === 0) return {};
  const fields = ["firstName", "lastName", ...extraFields];
  return {
    AND: terms.map((t) => ({
      OR: fields.map((f) => ({ [f]: { contains: t, mode: "insensitive" } })),
    })),
  };
};

export const withSalary = <T extends { basicSalary: unknown }>(row: T) => ({
  ...row,
  basicSalary: row.basicSalary == null ? null : Number(row.basicSalary),
});