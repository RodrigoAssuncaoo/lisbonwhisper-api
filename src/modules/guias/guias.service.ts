/**
 * Serviço do módulo `guias`: gestão dos guias turísticos e pesquisa por nome/idioma.
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { GuiaInput } from './guias.schema';

export async function listarGuias(filtros: { q?: string; idioma?: string }) {
    return prisma.guias.findMany({
        where: {
            ...(filtros.q && {
                OR: [
                    { nome: { contains: filtros.q } },
                    { email: { contains: filtros.q } },
                ],
            }),
            ...(filtros.idioma && {
                idiomasFalados: { contains: filtros.idioma },
            }),
        },
        include: {
            _count: { select: { roteiro_compras: true } },
        },
        orderBy: { id: 'asc' },
    });
}

export async function obterGuia(id: number) {
    const guia = await prisma.guias.findUnique({
        where: { id },
        include: {
            roteiro_compras: {
                include: {
                    roteiros: { select: { id: true, nome: true } },
                    users: { select: { id: true, nome: true } },
                },
                orderBy: { data_inicio: 'desc' },
            },
        },
    });
    if (!guia) {
        throw new AppError('Guia não encontrado.', 404);
    }
    return guia;
}

export async function criarGuia(dados: GuiaInput) {
    return prisma.guias.create({ data: dados });
}

export async function atualizarGuia(id: number, dados: GuiaInput) {
    await obterGuia(id);
    return prisma.guias.update({
        where: { id },
        data: dados,
    });
}

export async function eliminarGuia(id: number) {
    await obterGuia(id);
    await prisma.guias.delete({ where: { id } });
}
