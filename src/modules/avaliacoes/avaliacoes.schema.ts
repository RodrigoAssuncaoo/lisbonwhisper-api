import { z } from 'zod';

/** Validação para criação de uma avaliação sobre um roteiro (nota de 1 a 10). */
export const criarAvaliacaoSchema = z.object({
    id_roteiro: z.coerce.number().int().positive('Roteiro inválido.'),
    avaliacao_roteiro: z.coerce
        .number()
        .int()
        .min(1, 'A nota mínima é 1.')
        .max(10, 'A nota máxima é 10.'),
    comentario: z.string().trim().max(255).nullable().optional(),
});

/** Validação para atualização de uma avaliação existente. */
export const atualizarAvaliacaoSchema = z.object({
    avaliacao_roteiro: z.coerce
        .number()
        .int()
        .min(1, 'A nota mínima é 1.')
        .max(10, 'A nota máxima é 10.'),
    comentario: z.string().trim().max(255).nullable().optional(),
});

export type CriarAvaliacaoInput = z.infer<typeof criarAvaliacaoSchema>;
export type AtualizarAvaliacaoInput = z.infer<typeof atualizarAvaliacaoSchema>;
