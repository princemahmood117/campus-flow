/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Request, Response } from "express";
import { getActor } from "../../utils/requestMeta.js";
import { sendSuccess } from "../../utils/response.js";
import type { CrudService } from "./crud.service.js";

export const createCrudController = (service: CrudService, label: string) => ({
  async list(req: Request, res: Response) {
    const { items, meta } = await service.list(req.query as Record<string, any>);
    sendSuccess(res, items, `${label} list fetched`, 200, meta);
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await service.getById(req.params.id as string), `${label} fetched`);
  },

  async create(req: Request, res: Response) {
    sendSuccess(res, await service.create(req.body, getActor(req)), `${label} created`, 201);
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await service.update(req.params.id as string, req.body, getActor(req)), `${label} updated`);
  },

  async remove(req: Request, res: Response) {
    await service.remove(req.params.id as string, getActor(req));
    sendSuccess(res, null, `${label} deleted`);
  },
});

export type CrudController = ReturnType<typeof createCrudController>;