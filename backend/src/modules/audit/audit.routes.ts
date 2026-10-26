import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { PERMISSIONS } from "../../config/permissions.js";
import { AuditController, auditQuerySchema } from "./audit.controller.js";

const router = Router();

router.use(authenticate, authorize(PERMISSIONS.AUDIT_READ));

router.get("/", validate(auditQuerySchema), AuditController.list);
router.get("/login-history", validate(auditQuerySchema), AuditController.loginHistory);

export default router;