/**
 * Serviço do módulo `pontos`: gestão dos pontos de interesse de Lisboa.
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { PontoInput } from './pontos.schema';

export async function listarPontos(q?: string) {
    return prisma.pontos.findMany({
        where: q ? { nome: { contains: q } } : undefined,
        orderBy: { id: 'asc' },
        include: {
            _count: { select: { roteiro_pontos: true } },
        },
    });
}

export async function obterPonto(id: number) {
    const ponto = await prisma.pontos.findUnique({
        where: { id },
        include: {
            roteiro_pontos: {
                include: { roteiros: true },
            },
        },
    });
    if (!ponto) {
        throw new AppError('Ponto de interesse não encontrado.', 404);
    }
    return ponto;
}

export async function criarPonto(dados: PontoInput) {
    return prisma.pontos.create({
        data: {
            nome: dados.nome,
            latitude: dados.latitude,
            longitude: dados.longitude,
            ponto_inicial: dados.ponto_inicial,
            ponto_final: dados.ponto_final,
        },
    });
}

export async function atualizarPonto(id: number, dados: PontoInput) {
    await obterPonto(id);
    return prisma.pontos.update({
        where: { id },
        data: {
            nome: dados.nome,
            latitude: dados.latitude,
            longitude: dados.longitude,
            ponto_inicial: dados.ponto_inicial,
            ponto_final: dados.ponto_final,
        },
    });
}

export async function eliminarPonto(id: number) {
    await obterPonto(id);
    await prisma.pontos.delete({ where: { id } });
}
