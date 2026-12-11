import { Request, Response } from 'express';
import { AppError } from '../../utils/appError';
import { parseId } from '../../utils/parseId';
import * as service from './avaliacoes.service';

export async function listar(req: Request, res: Response) {
    const roteiroId = req.query.roteiroId ? parseId(req.query.roteiroId, 'roteiroId') : undefined;
    const userId = req.query.userId ? parseId(req.query.userId, 'userId') : undefined;
    const avaliacoes = await service.listarAvaliacoes({ roteiroId, userId });
    res.json(avaliacoes);
}

export async function obter(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID da avaliação');
    const avaliacao = await service.obterAvaliacao(id);
    res.json(avaliacao);
}

export async function criar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const criada = await service.criarAvaliacao(req.user.id, req.body);
    res.status(201).json(criada);
}

export async function atualizar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID da avaliação');
    const atualizada = await service.atualizarAvaliacao(id, req.user, req.body);
    res.json(atualizada);
}

export async function eliminar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID da avaliação');
    await service.eliminarAvaliacao(id, req.user);
    res.status(204).send();
}
