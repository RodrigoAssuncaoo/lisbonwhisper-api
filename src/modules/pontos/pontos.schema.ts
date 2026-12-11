import { z } from 'zod';

/** Validação para criar ou atualizar um ponto de interesse georreferenciado. */
export const pontoSchema = z.object({
    nome: z.string().trim().min(2, 'O nome do ponto é obrigatório.').max(255),
    latitude: z.coerce.number().min(-90, 'Latitude mínima: -90').max(90, 'Latitude máxima: 90'),
    longitude: z.coerce.number().min(-180, 'Longitude mínima: -180').max(180, 'Longitude máxima: 180'),
    ponto_inicial: z.boolean().default(false),
    ponto_final: z.boolean().default(false),
});

export type PontoInput = z.infer<typeof pontoSchema>;
