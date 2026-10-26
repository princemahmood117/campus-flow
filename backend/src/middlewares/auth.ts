import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { hasPermission, type Permission } from "../config/permissions.js";
import { ApiError } from "../utils/ApiError.js";
import { verifyAccessToken } from "../utils/token.js";
import type { Role } from "../generated/prisma/client.js";

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw ApiError.unauthorized("Authentication required");

  let payload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch {
    throw ApiError.unauthorized("Invalid or expired token");
  }

  // Checked against the DB so deactivation takes effect immediately
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) throw ApiError.unauthorized("Account not found or deactivated");

  req.user = { id: user.id, email: user.email, role: user.role };
  next();
};

export const authorizeRoles =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden("You do not have access to this resource");
    next();
  };

export const authorize =
  (...permissions: Permission[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw ApiError.unauthorized();
    const ok = permissions.every((p) => hasPermission(req.user!.role, p));
    if (!ok) throw ApiError.forbidden("You do not have permission to perform this action");
    next();
  };