import { Request, Response } from 'express';
import { AppError } from '../../utils/appError';
import * as service from './auth.service';

/** POST /api/auth/login (e alias POST /api/login) */
export async function login(req: Request, res: Response) {
    const resultado = await service.login(req.body);
    res.json(resultado);
}

/** POST /api/auth/register */
export async function register(req: Request, res: Response) {
    const resultado = await service.register(req.body);
    res.status(201).json(resultado);
}

/** GET /api/auth/me */
export async function me(req: Request, res: Response) {
    if (!req.user) {
        throw new AppError('Autenticação obrigatória.', 401);
    }
    const utilizador = await service.obterPerfil(req.user.id);
    res.json({ utilizador });
}

/** PUT /api/auth/me */
export async function atualizarMe(req: Request, res: Response) {
    if (!req.user) {
        throw new AppError('Autenticação obrigatória.', 401);
    }
    const resultado = await service.atualizarPerfil(req.user.id, req.body);
    res.json(resultado);
}
