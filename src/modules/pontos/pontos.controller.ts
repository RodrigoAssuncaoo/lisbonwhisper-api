import { Request, Response } from 'express';
import { parseId } from '../../utils/parseId';
import * as service from './pontos.service';

export async function listar(req: Request, res: Response) {
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;
    const pontos = await service.listarPontos(q);
    res.json(pontos);
}

export async function obter(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do ponto');
    const ponto = await service.obterPonto(id);
    res.json(ponto);
}

export async function criar(req: Request, res: Response) {
    const criado = await service.criarPonto(req.body);
    res.status(201).json(criado);
}

export async function atualizar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do ponto');
    const atualizado = await service.atualizarPonto(id, req.body);
    res.json(atualizado);
}

export async function eliminar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do ponto');
    await service.eliminarPonto(id);
    res.status(204).send();
}
