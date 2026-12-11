import { Request, Response } from 'express';
import { parseId } from '../../utils/parseId';
import * as service from './guias.service';

export async function listar(req: Request, res: Response) {
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;
    const idioma =
        typeof req.query.idioma === 'string' && req.query.idioma.trim()
            ? req.query.idioma.trim()
            : undefined;
    const guias = await service.listarGuias({ q, idioma });
    res.json(guias);
}

export async function obter(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do guia');
    const guia = await service.obterGuia(id);
    res.json(guia);
}

export async function criar(req: Request, res: Response) {
    const criado = await service.criarGuia(req.body);
    res.status(201).json(criado);
}

export async function atualizar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do guia');
    const atualizado = await service.atualizarGuia(id, req.body);
    res.json(atualizado);
}

export async function eliminar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do guia');
    await service.eliminarGuia(id);
    res.status(204).send();
}
