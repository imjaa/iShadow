import type { Request } from "express";
import { z } from "zod";
import { HttpError } from "./http-error";

/** Parse `data` with `schema` or throw a 400 with the field errors. */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const fields = r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    const first = fields[0];
    throw new HttpError(400, "VALIDATION_ERROR", first ? `${first.path || "body"}: ${first.message}` : "Invalid request", { fields });
  }
  return r.data;
}

export const body = <S extends z.ZodType>(req: Request, schema: S) => parse(schema, req.body ?? {});
export const params = <S extends z.ZodType>(req: Request, schema: S) => parse(schema, req.params);
export const query = <S extends z.ZodType>(req: Request, schema: S) => parse(schema, req.query);
