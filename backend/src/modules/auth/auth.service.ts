import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendMail } from "../../utils/mailer.js";
import { generateOpaqueToken, hashToken, signAccessToken } from "../../utils/token.js";
import type { RequestMeta } from "../../utils/requestMeta.js";
import { AuditService } from "../audit/audit.service.js";
import type { RegisterInput } from "./auth.validation.js";
import { Role } from "../../generated/prisma/client.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const RESET_TOKEN_MINUTES = 60;

export const userPublicSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  avatarUrl: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

const issueTokens = async (user: { id: string; role: Role }, meta: RequestMeta) => {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = generateOpaqueToken();

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    },
  });

  return { accessToken, refreshToken };
};

export const AuthService = {
  async register(input: RegisterInput, meta: RequestMeta) {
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
      userId: user.id,
      action: "REGISTER",
      entity: "User",
      entityId: user.id,
      ipAddress: meta.ipAddress,
    });

    return user;
  },

  async login(email: string, password: string, meta: RequestMeta) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      await AuditService.recordLogin({ email, status: "FAILED", reason: "UNKNOWN_USER", ...meta });
      throw ApiError.unauthorized("Invalid email or password");
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await AuditService.recordLogin({ userId: user.id, email, status: "FAILED", reason: "LOCKED", ...meta });
      throw ApiError.tooMany(`Account temporarily locked. Try again after ${LOCK_MINUTES} minutes.`);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
      const failed = user.failedLoginCount + 1;
      const lock = failed >= MAX_FAILED_ATTEMPTS;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: lock ? 0 : failed,
          lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null,
        },
      });
      await AuditService.recordLogin({
        userId: user.id,
        email,
        status: "FAILED",
        reason: lock ? "WRONG_PASSWORD_LOCKED" : "WRONG_PASSWORD",
        ...meta,
      });
      throw ApiError.unauthorized("Invalid email or password");
    }

    if (!user.isActive) {
      await AuditService.recordLogin({ userId: user.id, email, status: "FAILED", reason: "DEACTIVATED", ...meta });
      throw ApiError.forbidden("Your account has been deactivated. Contact the school administration.");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    const tokens = await issueTokens(user, meta);
    await AuditService.recordLogin({ userId: user.id, email, status: "SUCCESS", ...meta });
    await AuditService.log({ userId: user.id, action: "LOGIN", entity: "User", entityId: user.id, ipAddress: meta.ipAddress });

    const safeUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: userPublicSelect });
    return { user: safeUser, ...tokens };
  },

  async refresh(rawToken: string | undefined, meta: RequestMeta) {
    if (!rawToken) throw ApiError.unauthorized("Refresh token missing");

    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: { user: { select: { id: true, role: true, isActive: true } } },
    });
    if (!stored) throw ApiError.unauthorized("Invalid refresh token");

    // Reuse of a revoked token means possible theft, so revoke every session of this user
    if (stored.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw ApiError.unauthorized("Session expired, please log in again");
    }

    if (stored.expiresAt < new Date() || !stored.user.isActive) {
      throw ApiError.unauthorized("Session expired, please log in again");
    }

    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    return issueTokens(stored.user, meta); // rotation
  },

  async logout(rawToken: string | undefined) {
    if (!rawToken) return;
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    // Same response whether or not the account exists (prevents user enumeration)
    if (!user || !user.isActive) return;

    const raw = generateOpaqueToken();
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: hashToken(raw),
        userId: user.id,
        expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000),
      },
    });

    const link = `${env.CLIENT_URL}/reset-password?token=${raw}`;
    await sendMail({
      to: user.email,
      subject: "Reset your password",
      html: `<p>Hi ${user.firstName},</p>
             <p>Click the link below to reset your password. It expires in ${RESET_TOKEN_MINUTES} minutes.</p>
             <p><a href="${link}">${link}</a></p>
             <p>If you did not request this, ignore this email.</p>`,
    });
  },

  async resetPassword(rawToken: string, newPassword: string, meta: RequestMeta) {
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(rawToken) } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw ApiError.badRequest("Reset link is invalid or has expired");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
      }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await AuditService.log({
      userId: record.userId,
      action: "PASSWORD_RESET",
      entity: "User",
      entityId: record.userId,
      ipAddress: meta.ipAddress,
    });
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string, meta: RequestMeta) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw ApiError.badRequest("Current password is incorrect");

    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } }),
      prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);

    await AuditService.log({
      userId,
      action: "PASSWORD_CHANGE",
      entity: "User",
      entityId: userId,
      ipAddress: meta.ipAddress,
    });
  },

  async me(userId: string) {
    return prisma.user.findUniqueOrThrow({ where: { id: userId }, select: userPublicSelect });
  },
};