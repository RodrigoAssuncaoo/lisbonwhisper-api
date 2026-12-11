import { z } from 'zod';

/** Validação para criação administrativa de utilizadores. */
export const criarUserSchema = z.object({
    nome: z.string().trim().min(2, 'O nome é obrigatório.').max(255),
    email: z.string().trim().email('Email inválido.').max(255),
    contacto: z.string().trim().min(9, 'Contacto inválido.').max(15),
    password: z.string().min(4, 'A palavra-passe deve ter pelo menos 4 caracteres.').max(128),
    role: z.coerce.number().int().min(0).max(2).default(0),
});

/** Validação para atualização de utilizador (password opcional). */
export const atualizarUserSchema = z.object({
    nome: z.string().trim().min(2, 'O nome é obrigatório.').max(255),
    email: z.string().trim().email('Email inválido.').max(255),
    contacto: z.string().trim().min(9, 'Contacto inválido.').max(15),
    password: z.string().min(4, 'A palavra-passe deve ter pelo menos 4 caracteres.').max(128).optional().or(z.literal('')),
    role: z.coerce.number().int().min(0).max(2).optional(),
});

export type CriarUserInput = z.infer<typeof criarUserSchema>;
export type AtualizarUserInput = z.infer<typeof atualizarUserSchema>;
