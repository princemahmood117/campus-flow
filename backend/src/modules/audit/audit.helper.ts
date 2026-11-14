import type { Prisma, Role } from "../../generated/prisma/client.js";
import { AuditService } from "./audit.service.js";

export interface Actor {
  id: string;
  role: Role;
  ip?: string;
}

export const logAction = (
  actor: Actor,
  action: string,
  entity: string,
  entityId: string,
  metadata?: Prisma.InputJsonValue
) =>
  AuditService.log({
    userId: actor.id,
    action,
    entity,
    entityId,
    metadata,
    ipAddress: actor.ip,
  });