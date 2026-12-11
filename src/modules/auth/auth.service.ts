/**
 * Serviço de autenticação: registo, login com bcrypt + JWT,
 * consulta e atualização dos dados do utilizador autenticado.
 */
import bcrypt from 'bcrypt';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/appError';
import { gerarToken } from '../../utils/jwt';
import { ROLES } from '../../utils/roles';
import { AtualizarPerfilInput, LoginInput, RegisterInput } from './auth.schema';

const userPublicSelect = {
    id: true,
    nome: true,
    email: true,
    contacto: true,
    role: true,
    created_at: true,
} as const;

/**
 * Autentica um utilizador por email e palavra-passe e devolve token JWT + dados públicos.
 */
export async function login(dados: LoginInput) {
    const user = await prisma.users.findUnique({
        where: { email: dados.email },
        select: {
            ...userPublicSelect,
            password: true,
        },
    });

    if (!user) {
        throw new AppError('Email ou palavra-passe incorretos.', 401);
    }

    const passwordValida = await bcrypt.compare(dados.password, user.password);
    if (!passwordValida) {
        throw new AppError('Email ou palavra-passe incorretos.', 401);
    }

    const token = gerarToken({
        id: user.id,
        nome: user.nome,
        email: user.email,
        role: user.role,
    });

    const { password: _password, ...utilizador } = user;

    return {
        sucesso: true,
        mensagem: 'Login efetuado com sucesso!',
        token,
        utilizador,
    };
}

/**
 * Regista um novo utilizador com perfil `CLIENTE` (0), palavra-passe encriptada com bcrypt
 * e devolve imediatamente o token JWT.
 */
export async function register(dados: RegisterInput) {
    const existente = await prisma.users.findFirst({
        where: {
            OR: [{ email: dados.email }, { contacto: dados.contacto }],
        },
        select: { id: true, email: true, contacto: true },
    });

    if (existente) {
        const campo = existente.email === dados.email ? 'email' : 'contacto';
        throw new AppError(`Já existe um utilizador registado com este ${campo}.`, 409);
    }

    const passwordHash = await bcrypt.hash(dados.password, 10);

    const utilizador = await prisma.users.create({
        data: {
            nome: dados.nome,
            email: dados.email,
            contacto: dados.contacto,
            password: passwordHash,
            role: ROLES.CLIENTE,
        },
        select: userPublicSelect,
    });

    const token = gerarToken({
        id: utilizador.id,
        nome: utilizador.nome,
        email: utilizador.email,
        role: utilizador.role,
    });

    return {
        sucesso: true,
        mensagem: 'Conta criada com sucesso!',
        token,
        utilizador,
    };
}

/**
 * Obtém o perfil atualizado do utilizador autenticado a partir da base de dados.
 */
export async function obterPerfil(userId: number) {
    const utilizador = await prisma.users.findUnique({
        where: { id: userId },
        select: userPublicSelect,
    });

    if (!utilizador) {
        throw new AppError('Utilizador não encontrado.', 404);
    }

    return utilizador;
}

/**
 * Atualiza os dados do próprio utilizador autenticado (nome, email, contacto e,
 * opcionalmente, palavra-passe mediante confirmação da palavra-passe atual).
 * Emite um novo token JWT refletindo os dados atualizados.
 */
export async function atualizarPerfil(userId: number, dados: AtualizarPerfilInput) {
    const atual = await prisma.users.findUnique({
        where: { id: userId },
        select: {
            ...userPublicSelect,
            password: true,
        },
    });

    if (!atual) {
        throw new AppError('Utilizador não encontrado.', 404);
    }

    // Verifica se outro utilizador já usa o novo email ou contacto
    const conflito = await prisma.users.findFirst({
        where: {
            id: { not: userId },
            OR: [{ email: dados.email }, { contacto: dados.contacto }],
        },
        select: { id: true, email: true, contacto: true },
    });

    if (conflito) {
        const campo = conflito.email === dados.email ? 'email' : 'contacto';
        throw new AppError(`Já existe outra conta com este ${campo}.`, 409);
    }

    let novoHash: string | undefined;
    if (dados.novaPassword && dados.novaPassword.length > 0) {
        const valida = await bcrypt.compare(dados.passwordAtual || '', atual.password);
        if (!valida) {
            throw new AppError('A palavra-passe atual está incorreta.', 401);
        }
        novoHash = await bcrypt.hash(dados.novaPassword, 10);
    }

    const utilizador = await prisma.users.update({
        where: { id: userId },
        data: {
            nome: dados.nome,
            email: dados.email,
            contacto: dados.contacto,
            ...(novoHash && { password: novoHash }),
        },
        select: userPublicSelect,
    });

    const token = gerarToken({
        id: utilizador.id,
        nome: utilizador.nome,
        email: utilizador.email,
        role: utilizador.role,
    });

    return {
        sucesso: true,
        mensagem: 'Dados atualizados com sucesso!',
        token,
        utilizador,
    };
}
