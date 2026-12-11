import { z } from 'zod';

/** Validação para criar ou atualizar um guia turístico. */
export const guiaSchema = z.object({
    nome: z.string().trim().min(2, 'O nome do guia é obrigatório.').max(255),
    contacto: z.string().trim().min(9, 'Contacto inválido.').max(15),
    email: z.string().trim().email('Email inválido.').max(255),
    idiomasFalados: z.string().trim().min(2, 'Indica pelo menos um idioma.').max(255),
});

export type GuiaInput = z.infer<typeof guiaSchema>;
