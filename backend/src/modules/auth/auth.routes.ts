import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { authLimiter } from "../../middlewares/rateLimiter.js";
import { validate } from "../../middlewares/validate.js";
import { AuthController } from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.validation.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), AuthController.register);
router.post("/login", authLimiter, validate(loginSchema), AuthController.login);
router.post("/refresh", AuthController.refresh);
router.post("/logout", AuthController.logout);
router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), AuthController.resetPassword);
router.post("/change-password", authenticate, validate(changePasswordSchema), AuthController.changePassword);
router.get("/me", authenticate, AuthController.me);

export default router;