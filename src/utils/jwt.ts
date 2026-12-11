/**
 * Utilitários de geração e verificação de tokens JWT (JSON Web Token).
 */
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthTokenPayload {
    id: number;
    nome: string;
    email: string;
    role: number;
}

/**
 * Gera um token JWT assinado contendo a identidade básica do utilizador.
 */
export function gerarToken(payload: AuthTokenPayload): string {
    const options: SignOptions = {
        expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, env.JWT_SECRET, options);
}

/**
 * Valida a assinatura e expiração de um token JWT e devolve o payload decodificado.
 */
export function verificarToken(token: string): AuthTokenPayload {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string' || !decoded || typeof decoded.id !== 'number') {
        throw new Error('Token inválido.');
    }
    return {
        id: decoded.id,
        nome: String(decoded.nome ?? ''),
        email: String(decoded.email ?? ''),
        role: Number(decoded.role ?? 0),
    };
}
