import { Request, Response } from 'express';
import { parseId } from '../../utils/parseId';
import * as service from './tipos-roteiro.service';

export async function listar(_req: Request, res: Response) {
    const tipos = await service.listarTipos();
    res.json(tipos);
}

export async function obter(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do tipo de roteiro');
    const tipo = await service.obterTipo(id);
    res.json(tipo);
}

export async function criar(req: Request, res: Response) {
    const criado = await service.criarTipo(req.body);
    res.status(201).json(criado);
}

export async function atualizar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do tipo de roteiro');
    const atualizado = await service.atualizarTipo(id, req.body);
    res.json(atualizado);
}

export async function eliminar(req: Request, res: Response) {
    const id = parseId(req.params.id, 'ID do tipo de roteiro');
    await service.eliminarTipo(id);
    res.status(204).send();
}
