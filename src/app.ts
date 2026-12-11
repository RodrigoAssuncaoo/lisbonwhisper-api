/**
 * Configuração principal da aplicação Express — Lisbon Whisper API + Admin Dashboard.
 *
 * Separa a criação do `app` (testável sem abrir porta TCP) do arranque em `src/server.ts`.
 */
import express from 'express';
import cors from 'cors';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { prisma } from './config/prisma';
import { openApiSpec } from './docs/openapi';
import { errorHandler } from './middlewares/error.middleware';
import { validateBody } from './middlewares/validate.middleware';

// Routers modulares
import authRoutes from './modules/auth/auth.routes';
import { login as loginController } from './modules/auth/auth.controller';
import { loginSchema } from './modules/auth/auth.schema';
import tiposRoteiroRoutes from './modules/tipos-roteiro/tipos-roteiro.routes';
import roteirosRoutes from './modules/roteiros/roteiros.routes';
import pontosRoutes from './modules/pontos/pontos.routes';
import guiasRoutes from './modules/guias/guias.routes';
import avaliacoesRoutes from './modules/avaliacoes/avaliacoes.routes';
import reservasRoutes from './modules/reservas/reservas.routes';
import usersRoutes from './modules/users/users.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';

const app = express();

// Caminho dos ficheiros estáticos do Dashboard (funciona em `src/` e compilado em `dist/`)
const publicDir = path.join(__dirname, '..', 'src', 'public');

// -----------------------------------------------------------------------------
// Middlewares globais
// -----------------------------------------------------------------------------
app.use(cors());
app.use(express.json());
app.use(express.static(publicDir));

// -----------------------------------------------------------------------------
// Frontend estático (Dashboard de Administração)
// -----------------------------------------------------------------------------
app.get('/', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
});

// -----------------------------------------------------------------------------
// Documentação interativa Swagger / OpenAPI
// -----------------------------------------------------------------------------
app.get('/api/docs.json', (_req, res) => {
    res.json(openApiSpec);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// -----------------------------------------------------------------------------
// Sistema & Verificação de Saúde (Health Check)
// -----------------------------------------------------------------------------
app.get('/api', (_req, res) => {
    res.json({
        nome: 'Lisbon Whisper API',
        versao: '2.0.0',
        estado: 'online',
        documentacao: '/api/docs',
        health: '/api/health',
    });
});

app.get('/api/health', async (_req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({
            conectado: true,
            mensagem: 'Base de dados conectada!',
        });
    } catch (error) {
        console.error('Erro na ligação à base de dados:', error);
        res.status(500).json({
            conectado: false,
            mensagem: 'Erro na ligação à base de dados.',
        });
    }
});

// -----------------------------------------------------------------------------
// Rotas REST da API (/api/*)
// -----------------------------------------------------------------------------
app.use('/api/auth', authRoutes);
// Alias de compatibilidade para clientes que ainda chamem POST /api/login
app.post('/api/login', validateBody(loginSchema), loginController);

app.use('/api/tipos-roteiro', tiposRoteiroRoutes);
app.use('/api/roteiros', roteirosRoutes);
app.use('/api/pontos', pontosRoutes);
app.use('/api/guias', guiasRoutes);
app.use('/api/avaliacoes', avaliacoesRoutes);
app.use('/api/reservas', reservasRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Aliases de compatibilidade sem prefixo `/api`
app.use('/tipos-roteiro', tiposRoteiroRoutes);
app.use('/roteiros', roteirosRoutes);

// 404 uniforme para endpoints /api inexistentes
app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'Endpoint não encontrado.' });
});

// Middleware global de erros (tem de ser sempre o último registado)
app.use(errorHandler);

export default app;
