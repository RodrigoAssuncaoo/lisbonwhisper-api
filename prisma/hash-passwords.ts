/**
 * Script utilitário para encriptar (bcrypt) quaisquer palavras-passe em texto simples
 * que ainda existam na tabela `users`.
 *
 * Execução: `npm run hash-passwords`
 */
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const users = await prisma.users.findMany({
        select: { id: true, password: true },
    });

    let atualizadas = 0;

    for (const user of users) {
        // Ignora registos que já contenham hash bcrypt ($2a$, $2b$, $2y$).
        if (user.password.startsWith('$2')) continue;

        const hash = await bcrypt.hash(user.password, 10);
        await prisma.users.update({
            where: { id: user.id },
            data: { password: hash },
        });
        atualizadas++;
    }

    console.log(`Passwords atualizadas com bcrypt: ${atualizadas}`);
}

main()
    .catch((error) => {
        console.error('Erro ao encriptar passwords:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
