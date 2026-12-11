/**
 * Suite de testes automatizados (Vitest + Supertest) para a Lisbon Whisper API.
 * Faz mock do PrismaClient para validar rotas, middlewares JWT/roles, validações Zod
 * e tratamento global de erros de forma rápida e independente do MySQL.
 */
import bcrypt from 'bcrypt';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock do PrismaClient antes de importar `app`
const prismaMock = vi.hoisted(() => ({
    $queryRaw: vi.fn(),
    users: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
    },
    tipo_roteiros: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
    },
    roteiros: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
    },
    pontos: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        count: vi.fn(),
    },
    guias: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn(),
    },
    avaliacoes: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        count: vi.fn(),
        aggregate: vi.fn(),
    },
    roteiro_compras: {
        findMany: vi.fn(),
        count: vi.fn(),
    },
    roteiro_pontos: {
        findFirst: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
    },
}));

vi.mock('../src/config/prisma', () => ({
    prisma: prismaMock,
}));

import app from '../src/app';
import { gerarToken } from '../src/utils/jwt';
import { ROLES } from '../src/utils/roles';

const adminToken = gerarToken({
    id: 1,
    nome: 'João Silva',
    email: 'joao.silva@gmail.com',
    role: ROLES.ADMIN,
});

const clienteToken = gerarToken({
    id: 4,
    nome: 'Ana Ferreira',
    email: 'ana.ferreira@gmail.com',
    role: ROLES.CLIENTE,
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe('Sistema & Documentação', () => {
    it('GET /api devolve metadados da API', async () => {
        const res = await request(app).get('/api');
        expect(res.status).toBe(200);
        expect(res.body.nome).toBe('Lisbon Whisper API');
        expect(res.body.documentacao).toBe('/api/docs');
    });

    it('GET /api/health devolve 200 quando o MySQL responde', async () => {
        prismaMock.$queryRaw.mockResolvedValueOnce([{ '1': 1 }]);
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body.conectado).toBe(true);
    });

    it('GET /api/health devolve 500 quando o MySQL falha', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        prismaMock.$queryRaw.mockRejectedValueOnce(new Error('Connection refused'));
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(500);
        expect(res.body.conectado).toBe(false);
        consoleSpy.mockRestore();
    });

    it('GET /api/docs.json expõe especificação OpenAPI 3.0.3', async () => {
        const res = await request(app).get('/api/docs.json');
        expect(res.status).toBe(200);
        expect(res.body.openapi).toBe('3.0.3');
        expect(res.body.paths['/api/auth/login']).toBeDefined();
    });

    it('GET /api/rota-inexistente devolve 404 JSON', async () => {
        const res = await request(app).get('/api/rota-inexistente');
        expect(res.status).toBe(404);
        expect(res.body.erro).toBe('Endpoint não encontrado.');
    });
});

describe('Autenticação (/api/auth)', () => {
    it('rejeita login com payload inválido (Zod 400)', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'email-invalido', password: '' });
        expect(res.status).toBe(400);
        expect(res.body.erro).toBe('Dados de entrada inválidos.');
    });

    it('autentica utilizador válido, devolve JWT e omite password', async () => {
        const hash = await bcrypt.hash('1234', 4);
        prismaMock.users.findUnique.mockResolvedValueOnce({
            id: 1,
            nome: 'João Silva',
            email: 'joao.silva@gmail.com',
            contacto: '912345678',
            role: ROLES.ADMIN,
            created_at: new Date(),
            password: hash,
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'joao.silva@gmail.com', password: '1234' });

        expect(res.status).toBe(200);
        expect(res.body.sucesso).toBe(true);
        expect(typeof res.body.token).toBe('string');
        expect(res.body.utilizador.email).toBe('joao.silva@gmail.com');
        expect(res.body.utilizador.password).toBeUndefined();
    });

    it('rejeita login com palavra-passe errada (401)', async () => {
        const hash = await bcrypt.hash('1234', 4);
        prismaMock.users.findUnique.mockResolvedValueOnce({
            id: 1,
            nome: 'João Silva',
            email: 'joao.silva@gmail.com',
            contacto: '912345678',
            role: ROLES.ADMIN,
            created_at: new Date(),
            password: hash,
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'joao.silva@gmail.com', password: 'errada' });

        expect(res.status).toBe(401);
    });

    it('GET /api/auth/me exige token JWT', async () => {
        const res = await request(app).get('/api/auth/me');
        expect(res.status).toBe(401);
    });

    it('GET /api/auth/me devolve perfil quando autenticado', async () => {
        prismaMock.users.findUnique.mockResolvedValueOnce({
            id: 1,
            nome: 'João Silva',
            email: 'joao.silva@gmail.com',
            contacto: '912345678',
            role: ROLES.ADMIN,
            created_at: new Date(),
        });

        const res = await request(app)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.utilizador.role).toBe(ROLES.ADMIN);
    });

    it('PUT /api/auth/me atualiza dados próprios, valida passwordAtual e devolve novo JWT', async () => {
        const hashAtual = await bcrypt.hash('1234', 4);

        // Falha Zod (400) se enviar novaPassword sem passwordAtual
        const resSemAtual = await request(app)
            .put('/api/auth/me')
            .set('Authorization', `Bearer ${clienteToken}`)
            .send({
                nome: 'Ana Atualizada',
                email: 'ana.ferreira@gmail.com',
                contacto: '912345681',
                novaPassword: 'nova5678',
            });
        expect(resSemAtual.status).toBe(400);

        // Falha 401 se passwordAtual estiver incorreta
        prismaMock.users.findUnique.mockResolvedValueOnce({
            id: 4,
            nome: 'Ana Ferreira',
            email: 'ana.ferreira@gmail.com',
            contacto: '912345681',
            role: ROLES.CLIENTE,
            created_at: new Date(),
            password: hashAtual,
        });
        prismaMock.users.findFirst.mockResolvedValueOnce(null);

        const resPassErrada = await request(app)
            .put('/api/auth/me')
            .set('Authorization', `Bearer ${clienteToken}`)
            .send({
                nome: 'Ana Atualizada',
                email: 'ana.ferreira@gmail.com',
                contacto: '912345681',
                passwordAtual: 'errada',
                novaPassword: 'nova5678',
            });
        expect(resPassErrada.status).toBe(401);

        // Sucesso (200) com passwordAtual correta -> devolve utilizador atualizado + novo token
        prismaMock.users.findUnique.mockResolvedValueOnce({
            id: 4,
            nome: 'Ana Ferreira',
            email: 'ana.ferreira@gmail.com',
            contacto: '912345681',
            role: ROLES.CLIENTE,
            created_at: new Date(),
            password: hashAtual,
        });
        prismaMock.users.findFirst.mockResolvedValueOnce(null);
        prismaMock.users.update.mockResolvedValueOnce({
            id: 4,
            nome: 'Ana Atualizada',
            email: 'ana.nova@gmail.com',
            contacto: '919999999',
            role: ROLES.CLIENTE,
            created_at: new Date(),
        });

        const resOk = await request(app)
            .put('/api/auth/me')
            .set('Authorization', `Bearer ${clienteToken}`)
            .send({
                nome: 'Ana Atualizada',
                email: 'ana.nova@gmail.com',
                contacto: '919999999',
                passwordAtual: '1234',
                novaPassword: 'nova5678',
            });

        expect(resOk.status).toBe(200);
        expect(resOk.body.sucesso).toBe(true);
        expect(typeof resOk.body.token).toBe('string');
        expect(resOk.body.utilizador.nome).toBe('Ana Atualizada');
        expect(resOk.body.utilizador.password).toBeUndefined();
    });
});

describe('Autorização & Módulos REST', () => {
    it('GET /api/dashboard/stats bloqueia Cliente (403) e permite Admin (200)', async () => {
        const resCliente = await request(app)
            .get('/api/dashboard/stats')
            .set('Authorization', `Bearer ${clienteToken}`);
        expect(resCliente.status).toBe(403);

        prismaMock.users.count.mockResolvedValueOnce(87);
        prismaMock.tipo_roteiros.count.mockResolvedValueOnce(6);
        prismaMock.roteiros.count.mockResolvedValueOnce(26);
        prismaMock.pontos.count.mockResolvedValueOnce(261);
        prismaMock.guias.count.mockResolvedValueOnce(13);
        prismaMock.roteiro_compras.count.mockResolvedValueOnce(3);
        prismaMock.avaliacoes.count.mockResolvedValueOnce(375);
        prismaMock.avaliacoes.aggregate.mockResolvedValueOnce({ _avg: { avaliacao_roteiro: 7.42 } });
        prismaMock.tipo_roteiros.findMany.mockResolvedValueOnce([
            { id: 1, nome: 'History', _count: { roteiros: 6 } },
        ]);
        prismaMock.roteiros.findMany.mockResolvedValueOnce([
            { id: 1, nome: 'Tour Old Town', tipo_roteiros: { nome: 'History' }, avaliacoes: [{ avaliacao_roteiro: 9 }] },
        ]);
        prismaMock.roteiro_compras.findMany.mockResolvedValueOnce([]);
        prismaMock.avaliacoes.findMany.mockResolvedValueOnce([]);

        const resAdmin = await request(app)
            .get('/api/dashboard/stats')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(resAdmin.status).toBe(200);
        expect(resAdmin.body.kpis.totalRoteiros).toBe(26);
        expect(resAdmin.body.kpis.mediaAvaliacaoGlobal).toBe(7.42);
    });

    it('GET /api/roteiros calcula corretamente média e contagem de avaliações', async () => {
        prismaMock.roteiros.findMany.mockResolvedValueOnce([
            {
                id: 1,
                id_tipo_roteiro: 1,
                nome: 'Tour Old Town',
                picPath: '1.jpg',
                tipo_roteiros: { id: 1, nome: 'History', picPath: '1.png' },
                avaliacoes: [{ avaliacao_roteiro: 8 }, { avaliacao_roteiro: 10 }],
                _count: { roteiro_pontos: 8, roteiro_compras: 2 },
            },
        ]);

        const res = await request(app).get('/api/roteiros');
        expect(res.status).toBe(200);
        expect(res.body[0].media_avaliacao).toBe(9);
        expect(res.body[0].total_avaliacoes).toBe(2);
        expect(res.body[0].total_pontos).toBe(8);
    });

    it('POST /api/roteiros rejeita Cliente (403), exige mín. 2 pontos distintos (400) e cria quando Admin (201)', async () => {
        const resForbidden = await request(app)
            .post('/api/roteiros')
            .set('Authorization', `Bearer ${clienteToken}`)
            .send({ nome: 'Novo Tour', id_tipo_roteiro: 1, pontosIds: [1, 2] });
        expect(resForbidden.status).toBe(403);

        // Menos de 2 pontos -> 400
        const resUmPonto = await request(app)
            .post('/api/roteiros')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ nome: 'Tour Incompleto', id_tipo_roteiro: 1, pontosIds: [1] });
        expect(resUmPonto.status).toBe(400);

        // Pontos repetidos -> 400
        const resDuplicado = await request(app)
            .post('/api/roteiros')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ nome: 'Tour Duplicado', id_tipo_roteiro: 1, pontosIds: [1, 1] });
        expect(resDuplicado.status).toBe(400);

        // Criação válida com 2 pontos (inicial e final)
        prismaMock.tipo_roteiros.findUnique.mockResolvedValueOnce({ id: 1, nome: 'History' });
        prismaMock.pontos.findMany.mockResolvedValueOnce([{ id: 1 }, { id: 2 }]);
        prismaMock.roteiros.create.mockResolvedValueOnce({
            id: 27,
            nome: 'Alfama Secreta',
            id_tipo_roteiro: 1,
            picPath: null,
            tipo_roteiros: { id: 1, nome: 'History' },
            roteiro_pontos: [
                { id: 300, id_roteiro: 27, id_ponto: 1, ordem: 1, pontos: { id: 1, nome: 'Sé de Lisboa' } },
                { id: 301, id_roteiro: 27, id_ponto: 2, ordem: 2, pontos: { id: 2, nome: 'Portas do Sol' } },
            ],
        });

        const resOk = await request(app)
            .post('/api/roteiros')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ nome: 'Alfama Secreta', id_tipo_roteiro: 1, pontosIds: [1, 2] });
        expect(resOk.status).toBe(201);
        expect(resOk.body.nome).toBe('Alfama Secreta');
        expect(resOk.body.roteiro_pontos).toHaveLength(2);
    });

    it('DELETE /api/roteiros/:id/pontos/:roteiroPontoId impede ficar com menos de 2 pontos', async () => {
        prismaMock.roteiro_pontos.findFirst.mockResolvedValueOnce({
            id: 10,
            id_roteiro: 1,
            id_ponto: 2,
            ordem: 2,
        });
        prismaMock.roteiro_pontos.count.mockResolvedValueOnce(2);

        const res = await request(app)
            .delete('/api/roteiros/1/pontos/10')
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(400);
        expect(res.body.erro).toContain('pelo menos 2 pontos');
    });

    it('POST /api/avaliacoes valida intervalo da nota (1–10)', async () => {
        const res = await request(app)
            .post('/api/avaliacoes')
            .set('Authorization', `Bearer ${clienteToken}`)
            .send({ id_roteiro: 1, avaliacao_roteiro: 15 });
        expect(res.status).toBe(400);
    });

    it('DELETE /api/users/1 impede o administrador de eliminar a própria conta', async () => {
        const res = await request(app)
            .delete('/api/users/1')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(res.status).toBe(400);
        expect(res.body.erro).toContain('própria conta');
    });
});
