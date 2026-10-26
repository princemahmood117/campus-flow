import type { Request } from "express";

export const getMeta = (req: Request) => ({
  ipAddress: req.ip ?? undefined,
  userAgent: req.get("user-agent") ?? undefined,
});

export type RequestMeta = ReturnType<typeof getMeta>;