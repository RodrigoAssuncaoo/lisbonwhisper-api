import { Request, Response } from 'express';
import { AppError } from '../../utils/appError';
import { parseId } from '../../utils/parseId';
import * as service from './roteiros.service';

export async function listar(req: Request, res: Response) {
    let tipo: number | undefined;
    if (req.query.tipo !== undefined && req.query.tipo !== '') {
        tipo = Number(req.query.tipo);
        if (!Number.isInteger(tipo) || tipo <= 0) {
            throw new AppError('Parâmetro `tipo` inválido.', 400);
        }
    }
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;

    const roteiros = await service.listarRoteiros({ tipo, q });
    res.json(roteiros);
}

export async function obter(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do roteiro');
    const roteiro = await service.obterRoteiro(id);
    res.json(roteiro);
}

export async function criar(req: Request, res: Response) {
    const criado = await service.criarRoteiro(req.body);
    res.status(201).json(criado);
}

export async function atualizar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do roteiro');
    const atualizado = await service.atualizarRoteiro(id, req.body);
    res.json(atualizado);
}

export async function eliminar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do roteiro');
    await service.eliminarRoteiro(id);
    res.status(204).send();
}

export async function adicionarPonto(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do roteiro');
    const associacao = await service.adicionarPontoAoRoteiro(id, req.body);
    res.status(201).json(associacao);
}

export async function removerPonto(req: Request, res: Response) {
    const roteiroId = parseId(req.params.id, 'ID do roteiro');
    const roteiroPontoId = parseId(req.params.roteiroPontoId, 'ID da paragem');
    await service.removerPontoDoRoteiro(roteiroId, roteiroPontoId);
    res.status(204).send();
}
