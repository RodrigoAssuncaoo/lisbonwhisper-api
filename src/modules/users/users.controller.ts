import { Request, Response } from 'express';
import { AppError } from '../../utils/appError';
import { parseId } from '../../utils/parseId';
import * as service from './users.service';

export async function listar(req: Request, res: Response) {
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;
    let role: number | undefined;
    if (req.query.role !== undefined && req.query.role !== '') {
        role = Number(req.query.role);
        if (!Number.isInteger(role) || role < 0) {
            throw new AppError('Parâmetro `role` inválido.', 400);
        }
    }
    const users = await service.listarUsers({ q, role });
    res.json(users);
}

export async function obter(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID do utilizador');
    const user = await service.obterUser(id, req.user);
    res.json(user);
}

export async function criar(req: Request, res: Response) {
    const criado = await service.criarUser(req.body);
    res.status(201).json(criado);
}

export async function atualizar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID do utilizador');
    const atualizado = await service.atualizarUser(id, req.user, req.body);
    res.json(atualizado);
}

export async function eliminar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID do utilizador');
    await service.eliminarUser(id, req.user);
    res.status(204).send();
}
