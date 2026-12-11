import { Request, Response } from 'express';
import { AppError } from '../../utils/appError';
import { parseId } from '../../utils/parseId';
import * as service from './reservas.service';

export async function listar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const reservas = await service.listarReservas(req.user);
    res.json(reservas);
}

export async function obter(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID da reserva');
    const reserva = await service.obterReserva(id, req.user);
    res.json(reserva);
}

export async function criar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const criada = await service.criarReserva(req.user, req.body);
    res.status(201).json(criada);
}

export async function atualizar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID da reserva');
    const atualizada = await service.atualizarReserva(id, req.user, req.body);
    res.json(atualizada);
}

export async function eliminar(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID da reserva');
    await service.eliminarReserva(id, req.user);
    res.status(204).send();
}

export async function registarProgresso(req: Request, res: Response) {
    if (!req.user) throw new AppError('Autenticação obrigatória.', 401);
    const id = parseId(req.params.id, 'ID da reserva');
    const registo = await service.registarProgresso(id, req.user, req.body);
    res.status(201).json(registo);
}
