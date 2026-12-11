/**
 * Serviço de estatísticas agregadas para o Dashboard de Administração.
 */
import { prisma } from '../../config/prisma';

export async function obterEstatisticasDashboard() {
    const [
        totalUsers,
        totalTipos,
        totalRoteiros,
        totalPontos,
        totalGuias,
        totalReservas,
        totalAvaliacoes,
        mediaAgregada,
        roteirosPorTipo,
        roteirosComNotas,
        ultimasReservas,
        ultimasAvaliacoes,
    ] = await Promise.all([
        prisma.users.count(),
        prisma.tipo_roteiros.count(),
        prisma.roteiros.count(),
        prisma.pontos.count(),
        prisma.guias.count(),
        prisma.roteiro_compras.count(),
        prisma.avaliacoes.count(),
        prisma.avaliacoes.aggregate({
            _avg: { avaliacao_roteiro: true },
        }),
        prisma.tipo_roteiros.findMany({
            include: { _count: { select: { roteiros: true } } },
            orderBy: { id: 'asc' },
        }),
        prisma.roteiros.findMany({
            include: {
                tipo_roteiros: { select: { nome: true } },
                avaliacoes: { select: { avaliacao_roteiro: true } },
            },
        }),
        prisma.roteiro_compras.findMany({
            take: 6,
            orderBy: { id: 'desc' },
            include: {
                users: { select: { id: true, nome: true } },
                guias: { select: { id: true, nome: true } },
                roteiros: { select: { id: true, nome: true } },
            },
        }),
        prisma.avaliacoes.findMany({
            take: 6,
            orderBy: { id: 'desc' },
            include: {
                users: { select: { id: true, nome: true } },
                roteiros: { select: { id: true, nome: true } },
            },
        }),
    ]);

    const topRoteiros = roteirosComNotas
        .map((r) => {
            const notas = r.avaliacoes.map((a) => a.avaliacao_roteiro);
            const media = notas.length
                ? Number((notas.reduce((s, n) => s + n, 0) / notas.length).toFixed(2))
                : 0;
            return {
                id: r.id,
                nome: r.nome,
                tipo: r.tipo_roteiros.nome,
                media_avaliacao: media,
                total_avaliacoes: notas.length,
            };
        })
        .sort((a, b) => b.media_avaliacao - a.media_avaliacao || b.total_avaliacoes - a.total_avaliacoes)
        .slice(0, 6);

    return {
        kpis: {
            totalUsers,
            totalTipos,
            totalRoteiros,
            totalPontos,
            totalGuias,
            totalReservas,
            totalAvaliacoes,
            mediaAvaliacaoGlobal: mediaAgregada._avg.avaliacao_roteiro
                ? Number(mediaAgregada._avg.avaliacao_roteiro.toFixed(2))
                : 0,
        },
        distribuicaoPorTipo: roteirosPorTipo.map((t) => ({
            id: t.id,
            nome: t.nome,
            total: t._count.roteiros,
        })),
        topRoteiros,
        ultimasReservas,
        ultimasAvaliacoes,
    };
}
