import { z } from 'zod';

/**
 * Validação da lista ordenada de pontos de um roteiro:
 * - Obrigatório ter pelo menos 2 pontos (1.º = Ponto Inicial, último = Ponto Final).
 * - Não permite repetir o mesmo ponto no mesmo roteiro.
 */
const pontosIdsSchema = z
    .array(z.coerce.number().int().positive('Ponto de interesse inválido.'))
    .min(2, 'Um roteiro tem de ter pelo menos 2 pontos (ponto inicial e ponto final).')
    .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Não podes selecionar o mesmo ponto mais do que uma vez no roteiro.',
    });

/** Validação para criação de um roteiro (exige pelo menos 2 pontos: inicial e final). */
export const criarRoteiroSchema = z.object({
    nome: z.string().trim().min(2, 'O nome do roteiro é obrigatório.').max(255),
    id_tipo_roteiro: z.coerce.number().int().positive('Tipo de roteiro inválido.'),
    picPath: z.string().trim().max(500).nullable().optional(),
    pontosIds: pontosIdsSchema,
});

/** Validação para atualização de um roteiro (`pontosIds` opcional; se enviado, respeita mín. 2). */
export const atualizarRoteiroSchema = z.object({
    nome: z.string().trim().min(2, 'O nome do roteiro é obrigatório.').max(255),
    id_tipo_roteiro: z.coerce.number().int().positive('Tipo de roteiro inválido.'),
    picPath: z.string().trim().max(500).nullable().optional(),
    pontosIds: pontosIdsSchema.optional(),
});

/** Validação para associar um ponto de interesse adicional a um roteiro existente. */
export const adicionarPontoSchema = z.object({
    id_ponto: z.coerce.number().int().positive('Ponto de interesse inválido.'),
    ordem: z.coerce.number().int().positive('A ordem deve ser um inteiro positivo.').optional(),
});

export type CriarRoteiroInput = z.infer<typeof criarRoteiroSchema>;
export type AtualizarRoteiroInput = z.infer<typeof atualizarRoteiroSchema>;
export type AdicionarPontoInput = z.infer<typeof adicionarPontoSchema>;
