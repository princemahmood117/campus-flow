import { Router } from "express";
import { PERMISSIONS } from "../../config/permissions.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { UserController } from "./user.controller.js";
import {
  createUserSchema,
  idParamSchema,
  listUsersSchema,
  setStatusSchema,
  updateProfileSchema,
  updateUserSchema,
} from "./user.validation.js";

const router = Router();

router.use(authenticate);

// Own profile (any logged-in user). Must be above "/:id"
router.get("/profile", UserController.myProfile);
router.patch("/profile", validate(updateProfileSchema), UserController.updateMyProfile);

// Admin management
router.get("/", authorize(PERMISSIONS.USERS_READ), validate(listUsersSchema), UserController.list);
router.post("/", authorize(PERMISSIONS.USERS_CREATE), validate(createUserSchema), UserController.create);
router.get("/:id", authorize(PERMISSIONS.USERS_READ), validate(idParamSchema), UserController.getById);
router.patch("/:id", authorize(PERMISSIONS.USERS_UPDATE), validate(updateUserSchema), UserController.update);
router.patch("/:id/status", authorize(PERMISSIONS.USERS_UPDATE), validate(setStatusSchema), UserController.setStatus);

export default router;