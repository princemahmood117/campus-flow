import type { CookieOptions, Request, Response } from "express";
import { env, isProd } from "../../config/env.js";
import { sendSuccess } from "../../utils/response.js";
import { getMeta } from "../../utils/requestMeta.js";
import { AuthService } from "./auth.service.js";

const REFRESH_COOKIE = "refreshToken";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  path: "/api/v1/auth",
  maxAge: env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
};

export const AuthController = {
  async register(req: Request, res: Response) {
    const user = await AuthService.register(req.body, getMeta(req));
    sendSuccess(res, user, "Registration successful", 201);
  },

  async login(req: Request, res: Response) {
    const { user, accessToken, refreshToken } = await AuthService.login(
      req.body.email,
      req.body.password,
      getMeta(req)
    );
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
    sendSuccess(res, { user, accessToken }, "Login successful");
  },

  async refresh(req: Request, res: Response) {
    const { accessToken, refreshToken } = await AuthService.refresh(req.cookies?.[REFRESH_COOKIE], getMeta(req));
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
    sendSuccess(res, { accessToken }, "Token refreshed");
  },

  async logout(req: Request, res: Response) {
    await AuthService.logout(req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
    sendSuccess(res, null, "Logged out");
  },

  async forgotPassword(req: Request, res: Response) {
    await AuthService.forgotPassword(req.body.email);
    sendSuccess(res, null, "If an account exists, a reset link has been sent");
  },

  async resetPassword(req: Request, res: Response) {
    await AuthService.resetPassword(req.body.token, req.body.password, getMeta(req));
    sendSuccess(res, null, "Password reset successful. Please log in.");
  },

  async changePassword(req: Request, res: Response) {
    await AuthService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword, getMeta(req));
    res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
    sendSuccess(res, null, "Password changed. Please log in again.");
  },

  async me(req: Request, res: Response) {
    sendSuccess(res, await AuthService.me(req.user!.id));
  },
};