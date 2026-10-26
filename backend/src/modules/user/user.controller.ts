import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { UserService } from "./user.service.js";
import type { ListUsersQuery } from "./user.validation.js";

const actorOf = (req: Request) => ({ id: req.user!.id, role: req.user!.role });

export const UserController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await UserService.list(req.query as unknown as ListUsersQuery);
    sendSuccess(res, items, "Users fetched", 200, meta);
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await UserService.getById(req.params.id as string));
  },

  async create(req: Request, res: Response) {
    const user = await UserService.create(req.body, actorOf(req), req.ip);
    sendSuccess(res, user, "User created", 201);
  },

  async update(req: Request, res: Response) {
    const user = await UserService.update(req.params.id as string, req.body, actorOf(req), req.ip);
    sendSuccess(res, user, "User updated");
  },

  async setStatus(req: Request, res: Response) {
    const user = await UserService.setStatus(req.params.id as string, req.body.isActive, actorOf(req), req.ip);
    sendSuccess(res, user, req.body.isActive ? "User activated" : "User deactivated");
  },

  async myProfile(req: Request, res: Response) {
    sendSuccess(res, await UserService.getById(req.user!.id));
  },

  async updateMyProfile(req: Request, res: Response) {
    sendSuccess(res, await UserService.updateProfile(req.user!.id, req.body, req.ip), "Profile updated");
  },
};