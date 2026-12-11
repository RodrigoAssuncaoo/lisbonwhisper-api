/**
 * Middlewares de autenticação (JWT) e autorização por perfil (`role`).
 */
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { verificarToken } from '../utils/jwt';
import { RoleValue } from '../utils/roles';

/**
 * Exige um token Bearer válido no cabeçalho `Authorization`.
 * Em caso de sucesso, anexa os dados do utilizador a `req.user`.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        next(new AppError('Token de autenticação em falta.', 401));
        return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        next(new AppError('Token de autenticação inválido.', 401));
        return;
    }

    try {
        req.user = verificarToken(token);
        next();
    } catch {
        next(new AppError('Token inválido ou expirado. Inicia sessão novamente.', 401));
    }
}

/**
 * Restringe o acesso a utilizadores cujo `role` esteja na lista permitida.
 * Deve ser usado sempre após `requireAuth`.
 */
export function requireRole(...rolesPermitidos: RoleValue[]) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            next(new AppError('Autenticação obrigatória.', 401));
            return;
        }

        if (!rolesPermitidos.includes(req.user.role as RoleValue)) {
            next(new AppError('Sem permissões para realizar esta operação.', 403));
            return;
        }

        next();
    };
}
