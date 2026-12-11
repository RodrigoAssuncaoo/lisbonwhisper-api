/**
 * Middlewares genéricos de validação de pedidos com Zod.
 * Validam `req.body` (ou `req.query`) e substituem pelos dados limpos/tipados.
 */
import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

export function validateBody<T>(schema: ZodSchema<T>) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            next(parsed.error);
            return;
        }
        req.body = parsed.data;
        next();
    };
}
