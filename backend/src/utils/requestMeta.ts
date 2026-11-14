// import type { Request } from "express";

// export const getMeta = (req: Request) => ({
//   ipAddress: req.ip ?? undefined,
//   userAgent: req.get("user-agent") ?? undefined,
// });

// export type RequestMeta = ReturnType<typeof getMeta>;


import type { Request } from "express";

export const getMeta = (req: Request) => ({
  ipAddress: req.ip ?? undefined,
  userAgent: req.get("user-agent") ?? undefined,
});

export type RequestMeta = ReturnType<typeof getMeta>;

export const getActor = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  ip: req.ip ?? undefined,
});