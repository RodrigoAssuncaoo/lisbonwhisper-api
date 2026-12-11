import { z } from 'zod';

/** Validação para criar ou atualizar um tipo de roteiro. */
export const tipoRoteiroSchema = z.object({
    nome: z.string().trim().min(2, 'O nome é obrigatório (mín. 2 caracteres).').max(255),
    picPath: z.string().trim().max(500).nullable().optional(),
});

export type TipoRoteiroInput = z.infer<typeof tipoRoteiroSchema>;
