/**
 * Serviço do módulo `avaliacoes`: consulta, criação e moderação de avaliações.
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { AuthTokenPayload } from '../../utils/jwt';
import { ROLES } from '../../utils/roles';
import { AtualizarAvaliacaoInput, CriarAvaliacaoInput } from './avaliacoes.schema';

export async function listarAvaliacoes(filtros: { roteiroId?: number; userId?: number }) {
    return prisma.avaliacoes.findMany({
        where: {
            ...(filtros.roteiroId && { id_roteiro: filtros.roteiroId }),
            ...(filtros.userId && { user_id: filtros.userId }),
        },
        include: {
            users: { select: { id: true, nome: true, email: true } },
            roteiros: { select: { id: true, nome: true } },
        },
        orderBy: { id: 'desc' },
    });
}

export async function obterAvaliacao(id: number) {
    const avaliacao = await prisma.avaliacoes.findUnique({
        where: { id },
        include: {
            users: { select: { id: true, nome: true, email: true } },
            roteiros: { select: { id: true, nome: true } },
        },
    });
    if (!avaliacao) {
        throw new AppError('Avaliação não encontrada.', 404);
    }
    return avaliacao;
}

export async function criarAvaliacao(userId: number, dados: CriarAvaliacaoInput) {
    const roteiro = await prisma.roteiros.findUnique({ where: { id: dados.id_roteiro } });
    if (!roteiro) {
        throw new AppError('Roteiro não encontrado.', 404);
    }

    return prisma.avaliacoes.create({
        data: {
            user_id: userId,
            id_roteiro: dados.id_roteiro,
            avaliacao_roteiro: dados.avaliacao_roteiro,
            comentario: dados.comentario ?? null,
        },
        include: {
            users: { select: { id: true, nome: true, email: true } },
            roteiros: { select: { id: true, nome: true } },
        },
    });
}

export async function atualizarAvaliacao(
    id: number,
    ator: AuthTokenPayload,
    dados: AtualizarAvaliacaoInput
) {
    const existente = await obterAvaliacao(id);
    if (ator.role !== ROLES.ADMIN && existente.user_id !== ator.id) {
        throw new AppError('Só podes editar as tuas próprias avaliações.', 403);
    }

    return prisma.avaliacoes.update({
        where: { id },
        data: {
            avaliacao_roteiro: dados.avaliacao_roteiro,
            comentario: dados.comentario ?? null,
        },
        include: {
            users: { select: { id: true, nome: true, email: true } },
            roteiros: { select: { id: true, nome: true } },
        },
    });
}

export async function eliminarAvaliacao(id: number, ator: AuthTokenPayload) {
    const existente = await obterAvaliacao(id);
    if (ator.role !== ROLES.ADMIN && existente.user_id !== ator.id) {
        throw new AppError('Só podes eliminar as tuas próprias avaliações.', 403);
    }
    await prisma.avaliacoes.delete({ where: { id } });
}
