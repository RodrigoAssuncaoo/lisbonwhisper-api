/**
 * Valida e converte um parâmetro de rota (`req.params.id`, etc.) para inteiro positivo.
 * Lança `AppError(400)` caso o valor não seja um ID numérico válido.
 */
import { AppError } from './appError';

export function parseId(valor: unknown, campo = 'ID'): number {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError(`${campo} inválido.`, 400);
    }
    return numero;
}
