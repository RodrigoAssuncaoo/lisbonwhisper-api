/**
 * Middleware global de tratamento de erros do Express.
 * Centraliza a formatação de erros da aplicação (`AppError`), validações (`ZodError`),
 * erros conhecidos do Prisma (duplicados, registos inexistentes, FKs) e falhas inesperadas.
 */
import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError';

export function errorHandler(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    // 1. Erros controlados lançados pela própria aplicação
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            erro: err.message,
            ...(err.details ? { detalhes: err.details } : {}),
        });
        return;
    }

    // 2. Erros de validação de payload com Zod
    if (err instanceof ZodError) {
        const detalhes = err.issues.map((issue) => ({
            campo: issue.path.join('.'),
            mensagem: issue.message,
        }));
        res.status(400).json({
            erro: 'Dados de entrada inválidos.',
            detalhes,
        });
        return;
    }

    // 3. JSON malformado enviado no corpo do pedido
    if (err instanceof SyntaxError && 'status' in err) {
        res.status(400).json({ erro: 'JSON inválido no corpo do pedido.' });
        return;
    }

    // 4. Erros conhecidos da base de dados (Prisma)
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            res.status(409).json({
                erro: 'Já existe um registo com estes dados únicos (ex.: email ou contacto).',
            });
            return;
        }
        if (err.code === 'P2025') {
            res.status(404).json({ erro: 'Registo não encontrado.' });
            return;
        }
        if (err.code === 'P2003') {
            res.status(400).json({
                erro: 'Referência inválida ou registo ainda associado a outros dados.',
            });
            return;
        }
    }

    // 5. Fallback para erros inesperados
    console.error('Erro não tratado:', err);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
}
