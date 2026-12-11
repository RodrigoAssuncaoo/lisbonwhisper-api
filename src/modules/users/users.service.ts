/**
 * Serviço do módulo `users`: gestão de contas (nunca devolve o campo `password`).
 */
import bcrypt from 'bcrypt';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { AuthTokenPayload } from '../../utils/jwt';
import { ROLES } from '../../utils/roles';
import { AtualizarUserInput, CriarUserInput } from './users.schema';

const userSafeSelect = {
    id: true,
    nome: true,
    email: true,
    contacto: true,
    role: true,
    created_at: true,
    _count: {
        select: {
            avaliacoes: true,
            roteiro_compras: true,
        },
    },
} as const;

export async function listarUsers(filtros: { q?: string; role?: number }) {
    return prisma.users.findMany({
        where: {
            ...(filtros.q && {
                OR: [
                    { nome: { contains: filtros.q } },
                    { email: { contains: filtros.q } },
                    { contacto: { contains: filtros.q } },
                ],
            }),
            ...(filtros.role !== undefined && { role: filtros.role }),
        },
        select: userSafeSelect,
        orderBy: { id: 'asc' },
    });
}

export async function obterUser(id: number, ator: AuthTokenPayload) {
    if (ator.role !== ROLES.ADMIN && ator.id !== id) {
        throw new AppError('Sem permissões para consultar este utilizador.', 403);
    }

    const user = await prisma.users.findUnique({
        where: { id },
        select: userSafeSelect,
    });
    if (!user) {
        throw new AppError('Utilizador não encontrado.', 404);
    }
    return user;
}

export async function criarUser(dados: CriarUserInput) {
    const passwordHash = await bcrypt.hash(dados.password, 10);

    return prisma.users.create({
        data: {
            nome: dados.nome,
            email: dados.email,
            contacto: dados.contacto,
            password: passwordHash,
            role: dados.role,
        },
        select: userSafeSelect,
    });
}

export async function atualizarUser(id: number, ator: AuthTokenPayload, dados: AtualizarUserInput) {
    if (ator.role !== ROLES.ADMIN && ator.id !== id) {
        throw new AppError('Sem permissões para editar este utilizador.', 403);
    }

    await obterUser(id, ator);

    const passwordHash =
        dados.password && dados.password.length > 0
            ? await bcrypt.hash(dados.password, 10)
            : undefined;

    return prisma.users.update({
        where: { id },
        data: {
            nome: dados.nome,
            email: dados.email,
            contacto: dados.contacto,
            ...(passwordHash && { password: passwordHash }),
            // Apenas Administradores podem alterar o perfil (`role`) de um utilizador
            ...(ator.role === ROLES.ADMIN && dados.role !== undefined ? { role: dados.role } : {}),
        },
        select: userSafeSelect,
    });
}

export async function eliminarUser(id: number, ator: AuthTokenPayload) {
    if (ator.id === id) {
        throw new AppError('Não podes eliminar a tua própria conta de administrador.', 400);
    }
    await obterUser(id, ator);
    await prisma.users.delete({ where: { id } });
}
