import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { idParamSchema } from "../../utils/common-schemas.js";
import { mountCrud } from "../common/crud.routes.js";
import { ClassController, ClassSubjectController, SectionController } from "./structure.controller.js";
import { classSchemas, classSubjectsSchema, sectionSchemas } from "./structure.validation.js";

const router = Router();

router.use(authenticate);

router.get(
  "/classes/:id/subjects",
  authorize(PERMISSIONS.SCHOOL_READ),
  validate(idParamSchema),
  ClassSubjectController.list
);
router.put(
  "/classes/:id/subjects",
  authorize(PERMISSIONS.SCHOOL_MANAGE),
  validate(classSubjectsSchema),
  ClassSubjectController.replace
);

mountCrud(router, "/classes", ClassController, classSchemas);
mountCrud(router, "/sections", SectionController, sectionSchemas);

export default router;