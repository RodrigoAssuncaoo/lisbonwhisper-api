/**
 * Serviço do módulo `tipos-roteiro`: gestão das categorias de roteiros turísticos.
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { TipoRoteiroInput } from './tipos-roteiro.schema';

export async function listarTipos() {
    return prisma.tipo_roteiros.findMany({
        orderBy: { id: 'asc' },
        include: {
            _count: { select: { roteiros: true } },
        },
    });
}

export async function obterTipo(id: number) {
    const tipo = await prisma.tipo_roteiros.findUnique({
        where: { id },
        include: {
            roteiros: true,
            _count: { select: { roteiros: true } },
        },
    });
    if (!tipo) {
        throw new AppError('Tipo de roteiro não encontrado.', 404);
    }
    return tipo;
}

export async function criarTipo(dados: TipoRoteiroInput) {
    return prisma.tipo_roteiros.create({
        data: {
            nome: dados.nome,
            picPath: dados.picPath ?? null,
        },
    });
}

export async function atualizarTipo(id: number, dados: TipoRoteiroInput) {
    await obterTipo(id);
    return prisma.tipo_roteiros.update({
        where: { id },
        data: {
            nome: dados.nome,
            picPath: dados.picPath ?? null,
        },
    });
}

export async function eliminarTipo(id: number) {
    const tipo = await obterTipo(id);
    if (tipo._count.roteiros > 0) {
        throw new AppError(
            'Não é possível eliminar este tipo porque ainda existem roteiros associados.',
            409
        );
    }
    await prisma.tipo_roteiros.delete({ where: { id } });
}
