/**
 * Serviço do módulo `roteiros`: catálogo, pesquisa, cálculo de média de avaliações
 * e gestão das paragens ordenadas (`roteiro_pontos`, mínimo 2: inicial e final).
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { AdicionarPontoInput, AtualizarRoteiroInput, CriarRoteiroInput } from './roteiros.schema';

/** Garante que todos os IDs de pontos indicados existem na tabela `pontos`. */
async function validarPontosExistentes(pontosIds: number[]) {
    const encontrados = await prisma.pontos.findMany({
        where: { id: { in: pontosIds } },
        select: { id: true },
    });

    if (encontrados.length !== pontosIds.length) {
        const existentes = new Set(encontrados.map((p) => p.id));
        const emFalta = pontosIds.filter((id) => !existentes.has(id));
        throw new AppError(
            `Um ou mais pontos selecionados não existem (IDs: ${emFalta.join(', ')}).`,
            404
        );
    }
}

export async function listarRoteiros(filtros: { tipo?: number; q?: string }) {
    const roteiros = await prisma.roteiros.findMany({
        where: {
            ...(filtros.tipo && { id_tipo_roteiro: filtros.tipo }),
            ...(filtros.q && { nome: { contains: filtros.q } }),
        },
        include: {
            tipo_roteiros: true,
            avaliacoes: { select: { avaliacao_roteiro: true } },
            _count: {
                select: {
                    roteiro_pontos: true,
                    roteiro_compras: true,
                },
            },
        },
        orderBy: { id: 'asc' },
    });

    return roteiros.map(({ avaliacoes, _count, ...roteiro }) => {
        const notas = avaliacoes.map((a) => a.avaliacao_roteiro);
        const media = notas.length
            ? Number((notas.reduce((soma, n) => soma + n, 0) / notas.length).toFixed(2))
            : null;

        return {
            ...roteiro,
            media_avaliacao: media,
            total_avaliacoes: notas.length,
            total_pontos: _count.roteiro_pontos,
            total_reservas: _count.roteiro_compras,
        };
    });
}

export async function obterRoteiro(id: number) {
    const roteiro = await prisma.roteiros.findUnique({
        where: { id },
        include: {
            tipo_roteiros: true,
            roteiro_pontos: {
                include: { pontos: true },
                orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
            },
            avaliacoes: {
                include: {
                    users: { select: { id: true, nome: true } },
                },
                orderBy: { id: 'desc' },
            },
        },
    });

    if (!roteiro) {
        throw new AppError('Roteiro não encontrado.', 404);
    }

    const notas = roteiro.avaliacoes.map((a) => a.avaliacao_roteiro);
    const media = notas.length
        ? Number((notas.reduce((soma, n) => soma + n, 0) / notas.length).toFixed(2))
        : null;

    return {
        ...roteiro,
        media_avaliacao: media,
        total_avaliacoes: notas.length,
    };
}

/**
 * Cria um novo roteiro já com as respetivas paragens ordenadas
 * (1.º = ponto inicial, último = ponto final; mínimo 2 pontos).
 */
export async function criarRoteiro(dados: CriarRoteiroInput) {
    const tipo = await prisma.tipo_roteiros.findUnique({
        where: { id: dados.id_tipo_roteiro },
    });
    if (!tipo) {
        throw new AppError('Tipo de roteiro inexistente.', 404);
    }

    await validarPontosExistentes(dados.pontosIds);

    return prisma.roteiros.create({
        data: {
            nome: dados.nome,
            id_tipo_roteiro: dados.id_tipo_roteiro,
            picPath: dados.picPath ?? null,
            roteiro_pontos: {
                create: dados.pontosIds.map((id_ponto, index) => ({
                    id_ponto,
                    ordem: index + 1,
                })),
            },
        },
        include: {
            tipo_roteiros: true,
            roteiro_pontos: {
                include: { pontos: true },
                orderBy: { ordem: 'asc' },
            },
        },
    });
}

/**
 * Atualiza um roteiro. Se `pontosIds` for enviado (mín. 2), substitui a sequência de paragens.
 */
export async function atualizarRoteiro(id: number, dados: AtualizarRoteiroInput) {
    await obterRoteiro(id);

    const tipo = await prisma.tipo_roteiros.findUnique({
        where: { id: dados.id_tipo_roteiro },
    });
    if (!tipo) {
        throw new AppError('Tipo de roteiro inexistente.', 404);
    }

    if (dados.pontosIds) {
        await validarPontosExistentes(dados.pontosIds);
    }

    return prisma.roteiros.update({
        where: { id },
        data: {
            nome: dados.nome,
            id_tipo_roteiro: dados.id_tipo_roteiro,
            picPath: dados.picPath ?? null,
            ...(dados.pontosIds
                ? {
                      roteiro_pontos: {
                          deleteMany: {},
                          create: dados.pontosIds.map((id_ponto, index) => ({
                              id_ponto,
                              ordem: index + 1,
                          })),
                      },
                  }
                : {}),
        },
        include: {
            tipo_roteiros: true,
            roteiro_pontos: {
                include: { pontos: true },
                orderBy: { ordem: 'asc' },
            },
        },
    });
}

export async function eliminarRoteiro(id: number) {
    await obterRoteiro(id);
    await prisma.roteiros.delete({ where: { id } });
}

/**
 * Associa um ponto de interesse a um roteiro, atribuindo automaticamente a próxima ordem se omitida.
 */
export async function adicionarPontoAoRoteiro(roteiroId: number, dados: AdicionarPontoInput) {
    await obterRoteiro(roteiroId);

    const ponto = await prisma.pontos.findUnique({ where: { id: dados.id_ponto } });
    if (!ponto) {
        throw new AppError('Ponto de interesse não encontrado.', 404);
    }

    const duplicado = await prisma.roteiro_pontos.findFirst({
        where: { id_roteiro: roteiroId, id_ponto: dados.id_ponto },
    });
    if (duplicado) {
        throw new AppError('Este ponto já está associado a este roteiro.', 409);
    }

    let ordem = dados.ordem;
    if (!ordem) {
        const ultimo = await prisma.roteiro_pontos.findFirst({
            where: { id_roteiro: roteiroId },
            orderBy: { ordem: 'desc' },
            select: { ordem: true },
        });
        ordem = (ultimo?.ordem ?? 0) + 1;
    }

    return prisma.roteiro_pontos.create({
        data: {
            id_roteiro: roteiroId,
            id_ponto: dados.id_ponto,
            ordem,
        },
        include: { pontos: true },
    });
}

/**
 * Remove uma paragem de um roteiro, impedindo que o roteiro fique com menos de 2 pontos
 * (ponto inicial e ponto final obrigatórios).
 */
export async function removerPontoDoRoteiro(roteiroId: number, roteiroPontoId: number) {
    const associacao = await prisma.roteiro_pontos.findFirst({
        where: { id: roteiroPontoId, id_roteiro: roteiroId },
    });
    if (!associacao) {
        throw new AppError('Paragem não encontrada neste roteiro.', 404);
    }

    const totalParagens = await prisma.roteiro_pontos.count({
        where: { id_roteiro: roteiroId },
    });
    if (totalParagens <= 2) {
        throw new AppError(
            'Um roteiro tem de manter pelo menos 2 pontos (ponto inicial e ponto final).',
            400
        );
    }

    await prisma.roteiro_pontos.delete({ where: { id: roteiroPontoId } });
}
