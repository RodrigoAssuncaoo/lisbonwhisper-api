/**
 * Serviço do módulo `reservas` (`roteiro_compras`, `grupo_de_visitas` e progresso de visita).
 */
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { AuthTokenPayload } from '../../utils/jwt';
import { ROLES } from '../../utils/roles';
import { ProgressoPontoInput, ReservaInput } from './reservas.schema';

const reservaInclude = {
    users: { select: { id: true, nome: true, email: true, contacto: true } },
    guias: true,
    roteiros: {
        include: { tipo_roteiros: true },
    },
    grupo_de_visitas: {
        include: {
            users: { select: { id: true, nome: true, email: true } },
        },
    },
    roteiro_compra_roteiro_pontos: {
        include: {
            roteiro_pontos: {
                include: { pontos: true },
            },
        },
        orderBy: { data: 'asc' as const },
    },
};

/**
 * Lista reservas: Administradores veem todas; utilizadores comuns veem apenas as suas.
 */
export async function listarReservas(ator: AuthTokenPayload) {
    return prisma.roteiro_compras.findMany({
        where: ator.role === ROLES.ADMIN ? undefined : { id_users: ator.id },
        include: reservaInclude,
        orderBy: { data_inicio: 'desc' },
    });
}

export async function obterReserva(id: number, ator: AuthTokenPayload) {
    const reserva = await prisma.roteiro_compras.findUnique({
        where: { id },
        include: reservaInclude,
    });

    if (!reserva) {
        throw new AppError('Reserva não encontrada.', 404);
    }

    if (ator.role !== ROLES.ADMIN && reserva.id_users !== ator.id) {
        throw new AppError('Sem permissões para consultar esta reserva.', 403);
    }

    return reserva;
}

export async function criarReserva(ator: AuthTokenPayload, dados: ReservaInput) {
    // Apenas Admin pode criar uma reserva em nome de outro utilizador
    const targetUserId = ator.role === ROLES.ADMIN && dados.id_users ? dados.id_users : ator.id;

    const [user, guia, roteiro] = await Promise.all([
        prisma.users.findUnique({ where: { id: targetUserId }, select: { id: true } }),
        prisma.guias.findUnique({ where: { id: dados.id_guia }, select: { id: true } }),
        prisma.roteiros.findUnique({ where: { id: dados.id_roteiro }, select: { id: true } }),
    ]);

    if (!user) throw new AppError('Utilizador não encontrado.', 404);
    if (!guia) throw new AppError('Guia não encontrado.', 404);
    if (!roteiro) throw new AppError('Roteiro não encontrado.', 404);

    return prisma.roteiro_compras.create({
        data: {
            id_users: targetUserId,
            id_guia: dados.id_guia,
            id_roteiro: dados.id_roteiro,
            data_inicio: dados.data_inicio,
            data_fim: dados.data_fim,
            n_pessoas: dados.n_pessoas,
            observacoes: dados.observacoes ?? null,
            ...(dados.participantesIds?.length
                ? {
                      grupo_de_visitas: {
                          create: dados.participantesIds.map((uid) => ({ id_users: uid })),
                      },
                  }
                : {}),
        },
        include: reservaInclude,
    });
}

export async function atualizarReserva(id: number, ator: AuthTokenPayload, dados: ReservaInput) {
    const existente = await obterReserva(id, ator);
    const targetUserId =
        ator.role === ROLES.ADMIN && dados.id_users ? dados.id_users : existente.id_users;

    return prisma.roteiro_compras.update({
        where: { id },
        data: {
            id_users: targetUserId,
            id_guia: dados.id_guia,
            id_roteiro: dados.id_roteiro,
            data_inicio: dados.data_inicio,
            data_fim: dados.data_fim,
            n_pessoas: dados.n_pessoas,
            observacoes: dados.observacoes ?? null,
        },
        include: reservaInclude,
    });
}

export async function eliminarReserva(id: number, ator: AuthTokenPayload) {
    await obterReserva(id, ator);
    await prisma.roteiro_compras.delete({ where: { id } });
}

/**
 * Regista a passagem do grupo por um ponto específico durante uma visita guiada.
 */
export async function registarProgresso(
    reservaId: number,
    ator: AuthTokenPayload,
    dados: ProgressoPontoInput
) {
    const reserva = await obterReserva(reservaId, ator);

    const roteiroPonto = await prisma.roteiro_pontos.findFirst({
        where: {
            id: dados.id_roteiro_ponto,
            id_roteiro: reserva.id_roteiro,
        },
    });
    if (!roteiroPonto) {
        throw new AppError('Esta paragem não pertence ao roteiro reservado.', 400);
    }

    return prisma.roteiro_compra_roteiro_pontos.create({
        data: {
            id_roteiro_compra: reservaId,
            id_roteiro_ponto: dados.id_roteiro_ponto,
            data: dados.data ?? new Date(),
            observacoes: dados.observacoes ?? null,
        },
        include: {
            roteiro_pontos: { include: { pontos: true } },
        },
    });
}
