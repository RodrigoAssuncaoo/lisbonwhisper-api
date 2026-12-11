/**
 * Configuração centralizada de variáveis de ambiente.
 * Carrega o ficheiro `.env` e expõe valores tipados com defaults seguros para desenvolvimento.
 */
import 'dotenv/config';

export const env = {
    PORT: Number(process.env.PORT) || 3000,
    DATABASE_URL: process.env.DATABASE_URL ?? '',
    JWT_SECRET: process.env.JWT_SECRET || 'lisbonwhisper-dev-secret-change-in-production',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
} as const;
