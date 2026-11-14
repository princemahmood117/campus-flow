import type { Router } from "express";
import type { ZodType } from "zod";
import { PERMISSIONS } from "../../config/permissions.js";
import { authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import type { CrudController } from "./crud.controller.js";

interface Schemas {
  list: ZodType;
  id: ZodType;
  create: ZodType;
  update: ZodType;
}

// Reads need school:read (every role). Writes need school:manage (admins).
export const mountCrud = (router: Router, path: string, c: CrudController, s: Schemas) => {
  router.get(path, authorize(PERMISSIONS.SCHOOL_READ), validate(s.list), c.list);
  router.get(`${path}/:id`, authorize(PERMISSIONS.SCHOOL_READ), validate(s.id), c.getById);
  router.post(path, authorize(PERMISSIONS.SCHOOL_MANAGE), validate(s.create), c.create);
  router.patch(`${path}/:id`, authorize(PERMISSIONS.SCHOOL_MANAGE), validate(s.update), c.update);
  router.delete(`${path}/:id`, authorize(PERMISSIONS.SCHOOL_MANAGE), validate(s.id), c.remove);
};