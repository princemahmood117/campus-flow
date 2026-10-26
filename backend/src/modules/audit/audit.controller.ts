import type { Request, Response } from "express";
import { z } from "zod";
import { LoginStatus } from "../../generated/prisma/client.js";
import { sendSuccess } from "../../utils/response.js";
import { AuditService } from "./audit.service.js";

export const auditQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    entity: z.string().optional(),
    userId: z.string().optional(),
    status: z.enum(LoginStatus).optional(),
  }),
});

type AuditQuery = z.infer<typeof auditQuerySchema>["query"];

export const AuditController = {
  async list(req: Request, res: Response) {
    const q = req.query as unknown as AuditQuery;
    const { items, meta } = await AuditService.list(q);
    sendSuccess(res, items, "Audit logs fetched", 200, meta);
  },

  async loginHistory(req: Request, res: Response) {
    const q = req.query as unknown as AuditQuery;
    const { items, meta } = await AuditService.listLogins(q);
    sendSuccess(res, items, "Login history fetched", 200, meta);
  },
};