/**
 * Instância única (singleton) do PrismaClient partilhada por todos os serviços.
 * Evita abrir múltiplas pools de ligações desnecessárias ao MySQL.
 */
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
