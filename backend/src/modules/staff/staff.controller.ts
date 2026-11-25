import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import { StaffService } from "./staff.service.js";
import type { ListStaffQuery } from "./staff.validation.js";

const id = (req: Request) => req.params.id as string;


export const StaffController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await StaffService.list(req.query as unknown as ListStaffQuery);
    sendSuccess(res, items, "Staff fetched", 200, meta);
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await StaffService.getById(id(req)), "Staff member fetched");
  },

  async create(req: Request, res: Response) {
    sendSuccess(res, await StaffService.create(req.body, getActor(req)), "Staff member created", 201);
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await StaffService.update(id(req), req.body, getActor(req)), "Staff member updated");
  },

  async remove(req: Request, res: Response) {
    await StaffService.remove(id(req), getActor(req));
    sendSuccess(res, null, "Staff member deleted");
  },

  async setStatus(req: Request, res: Response) {
    const staff = await StaffService.setStatus(id(req), req.body.isActive, getActor(req));
    sendSuccess(res, staff, req.body.isActive ? "Staff member activated" : "Staff member deactivated");
  },

  async createAccount(req: Request, res: Response) {
    sendSuccess(res, await StaffService.createAccount(id(req), req.body.password, getActor(req)), "Login account created", 201);
  },
};