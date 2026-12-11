import { z } from 'zod';

/** Esquema de validação para início de sessão (`POST /api/auth/login`). */
export const loginSchema = z.object({
    email: z.string().trim().email('Indica um email válido.'),
    password: z.string().min(1, 'A palavra-passe é obrigatória.'),
});

/** Esquema de validação para registo de novo cliente (`POST /api/auth/register`). */
export const registerSchema = z.object({
    nome: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.').max(255),
    email: z.string().trim().email('Indica um email válido.').max(255),
    contacto: z.string().trim().min(9, 'Contacto inválido.').max(15),
    password: z.string().min(4, 'A palavra-passe deve ter pelo menos 4 caracteres.').max(128),
});

/**
 * Esquema de validação para o utilizador autenticado atualizar os seus próprios dados
 * (`PUT /api/auth/me`). Se indicar `novaPassword`, exige `passwordAtual`.
 */
export const atualizarPerfilSchema = z
    .object({
        nome: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.').max(255),
        email: z.string().trim().email('Indica um email válido.').max(255),
        contacto: z.string().trim().min(9, 'Contacto inválido.').max(15),
        passwordAtual: z.string().optional().or(z.literal('')),
        novaPassword: z
            .string()
            .min(4, 'A nova palavra-passe deve ter pelo menos 4 caracteres.')
            .max(128)
            .optional()
            .or(z.literal('')),
    })
    .refine(
        (data) => {
            if (data.novaPassword && data.novaPassword.length > 0) {
                return Boolean(data.passwordAtual && data.passwordAtual.length > 0);
            }
            return true;
        },
        {
            message: 'Indica a palavra-passe atual para poderes definir uma nova.',
            path: ['passwordAtual'],
        }
    );

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type AtualizarPerfilInput = z.infer<typeof atualizarPerfilSchema>;
