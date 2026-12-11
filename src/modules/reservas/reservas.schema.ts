import { z } from 'zod';

/** Validação para criar ou atualizar uma reserva (`roteiro_compras`). */
export const reservaSchema = z
    .object({
        id_users: z.coerce.number().int().positive('Utilizador inválido.').optional(),
        id_guia: z.coerce.number().int().positive('Guia inválido.'),
        id_roteiro: z.coerce.number().int().positive('Roteiro inválido.'),
        data_inicio: z.coerce.date({ invalid_type_error: 'Data de início inválida.' }),
        data_fim: z.coerce.date({ invalid_type_error: 'Data de fim inválida.' }),
        n_pessoas: z.coerce.number().int().min(1, 'Mínimo de 1 pessoa.').max(100, 'Máximo de 100 pessoas.'),
        observacoes: z.string().trim().max(255).nullable().optional(),
        participantesIds: z.array(z.coerce.number().int().positive()).optional(),
    })
    .refine((data) => data.data_fim > data.data_inicio, {
        message: 'A data de fim deve ser posterior à data de início.',
        path: ['data_fim'],
    });

/** Validação para registar passagem por um ponto durante uma reserva. */
export const progressoPontoSchema = z.object({
    id_roteiro_ponto: z.coerce.number().int().positive('Paragem do roteiro inválida.'),
    data: z.coerce.date().optional(),
    observacoes: z.string().trim().max(255).nullable().optional(),
});

export type ReservaInput = z.infer<typeof reservaSchema>;
export type ProgressoPontoInput = z.infer<typeof progressoPontoSchema>;
