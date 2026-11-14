/* eslint-disable @typescript-eslint/no-explicit-any */
import { ApiError } from "../../utils/ApiError.js";
import { logAction, type Actor } from "../audit/audit.helper.js";

// Loose on purpose: lets one factory serve many Prisma models without per-model generics
export interface Delegate {
  findMany(args: any): Promise<any[]>;
  count(args: any): Promise<number>;
  findUnique(args: any): Promise<any>;
  create(args: any): Promise<any>;
  update(args: any): Promise<any>;
  delete(args: any): Promise<any>;
}

export interface CrudOptions {
  entity: string;
  delegate: Delegate;
  searchFields?: string[]; // text columns searched with ?search=
  filterFields?: string[]; // query params applied as exact-match filters
  orderBy?: any;
  include?: any;
  beforeSave?: (data: any, existing?: any) => Promise<void>;
  beforeDelete?: (existing: any) => Promise<void>;
}

export const createCrudService = (o: CrudOptions) => {
  const buildWhere = (q: Record<string, any>) => {
    const where: Record<string, any> = {};
    for (const f of o.filterFields ?? []) {
      if (q[f] !== undefined && q[f] !== "") where[f] = q[f];
    }
    if (q.search && o.searchFields?.length) {
      where.OR = o.searchFields.map((f) => ({ [f]: { contains: q.search, mode: "insensitive" } }));
    }
    return where;
  };

  const findOrFail = async (id: string) => {
    const row = await o.delegate.findUnique({ where: { id } });
    if (!row) throw ApiError.notFound(`${o.entity} not found`);
    return row;
  };

  return {
    async list(q: Record<string, any>) {
      const where = buildWhere(q);

      if (q.all) {
        const items = await o.delegate.findMany({ where, orderBy: o.orderBy, include: o.include });
        return { items, meta: undefined };
      }

      const page = Number(q.page) || 1;
      const limit = Number(q.limit) || 20;
      const [items, total] = await Promise.all([
        o.delegate.findMany({
          where,
          orderBy: o.orderBy,
          include: o.include,
          skip: (page - 1) * limit,
          take: limit,
        }),
        o.delegate.count({ where }),
      ]);
      return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    },

    async getById(id: string) {
      const row = await o.delegate.findUnique({ where: { id }, include: o.include });
      if (!row) throw ApiError.notFound(`${o.entity} not found`);
      return row;
    },

    async create(data: any, actor: Actor) {
      await o.beforeSave?.(data);
      const row = await o.delegate.create({ data, include: o.include });
      await logAction(actor, "CREATE", o.entity, row.id, { changes: JSON.parse(JSON.stringify(data)) });
      return row;
    },

    async update(id: string, data: any, actor: Actor) {
      const existing = await findOrFail(id);
      await o.beforeSave?.(data, existing);
      const row = await o.delegate.update({ where: { id }, data, include: o.include });
      await logAction(actor, "UPDATE", o.entity, id, { changes: JSON.parse(JSON.stringify(data)) });
      return row;
    },

    async remove(id: string, actor: Actor) {
      const existing = await findOrFail(id);
      await o.beforeDelete?.(existing);
      await o.delegate.delete({ where: { id } });
      await logAction(actor, "DELETE", o.entity, id);
    },
  };
};

export type CrudService = ReturnType<typeof createCrudService>;