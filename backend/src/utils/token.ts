import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import type { Role } from "../generated/prisma/client.js";
import { env } from "../config/env.js";

export interface AccessPayload {
  sub: string;
  role: Role;
}

export const signAccessToken = (payload: AccessPayload) =>
  jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES as jwt.SignOptions["expiresIn"],
  });

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload & jwt.JwtPayload;

// Opaque random token (refresh / reset). Only its hash is stored in the DB.
export const generateOpaqueToken = () => crypto.randomBytes(48).toString("hex");

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");