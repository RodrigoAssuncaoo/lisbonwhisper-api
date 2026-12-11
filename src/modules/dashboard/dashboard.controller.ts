import { Request, Response } from 'express';
import * as service from './dashboard.service';

export async function stats(_req: Request, res: Response) {
    const dados = await service.obterEstatisticasDashboard();
    res.json(dados);
}
