/**
 * Especificação OpenAPI 3.0.3 da Lisbon Whisper API.
 * Disponibilizada em formato interativo em `/api/docs` (Swagger UI) e em JSON em `/api/docs.json`.
 */
export const openApiSpec = {
    openapi: '3.0.3',
    info: {
        title: 'Lisbon Whisper API',
        version: '2.0.0',
        description:
            'API REST para gestão de roteiros turísticos em Lisboa, pontos de interesse, guias, reservas, avaliações e utilizadores. Autenticação via JWT Bearer Token (`Authorization: Bearer <token>`). Perfis (`role`): `0 = Cliente`, `1 = Administrador`, `2 = Guia`.',
    },
    servers: [{ url: 'http://localhost:3000', description: 'Servidor local de desenvolvimento' }],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
            },
        },
        schemas: {
            Erro: {
                type: 'object',
                properties: {
                    erro: { type: 'string' },
                    detalhes: { type: 'array', items: { type: 'object' } },
                },
            },
            LoginRequest: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                    email: { type: 'string', format: 'email', example: 'joao.silva@gmail.com' },
                    password: { type: 'string', example: '1234' },
                },
            },
            RegisterRequest: {
                type: 'object',
                required: ['nome', 'email', 'contacto', 'password'],
                properties: {
                    nome: { type: 'string', example: 'Inês Costa' },
                    email: { type: 'string', format: 'email', example: 'ines.costa@example.com' },
                    contacto: { type: 'string', example: '919876543' },
                    password: { type: 'string', example: 'segredo123' },
                },
            },
            UpdateProfileRequest: {
                type: 'object',
                required: ['nome', 'email', 'contacto'],
                properties: {
                    nome: { type: 'string', example: 'João Silva' },
                    email: { type: 'string', format: 'email', example: 'joao.silva@gmail.com' },
                    contacto: { type: 'string', example: '912345678' },
                    passwordAtual: { type: 'string', description: 'Obrigatória apenas ao alterar a password', example: '1234' },
                    novaPassword: { type: 'string', description: 'Nova password (opcional)', example: 'nova1234' },
                },
            },
            TipoRoteiroInput: {
                type: 'object',
                required: ['nome'],
                properties: {
                    nome: { type: 'string', example: 'Miradouros' },
                    picPath: { type: 'string', nullable: true, example: '7.png' },
                },
            },
            RoteiroInput: {
                type: 'object',
                required: ['nome', 'id_tipo_roteiro', 'pontosIds'],
                properties: {
                    nome: { type: 'string', example: 'Alfama ao Pôr do Sol' },
                    id_tipo_roteiro: { type: 'integer', example: 1 },
                    picPath: { type: 'string', nullable: true, example: 'alfama.jpg' },
                    pontosIds: {
                        type: 'array',
                        minItems: 2,
                        items: { type: 'integer' },
                        description: 'Lista ordenada de IDs de pontos (mín. 2 distintos: 1.º = inicial, último = final)',
                        example: [1, 2, 3],
                    },
                },
            },
            PontoInput: {
                type: 'object',
                required: ['nome', 'latitude', 'longitude'],
                properties: {
                    nome: { type: 'string', example: 'Miradouro de Santa Luzia' },
                    latitude: { type: 'number', example: 38.71172 },
                    longitude: { type: 'number', example: -9.13036 },
                    ponto_inicial: { type: 'boolean', default: false },
                    ponto_final: { type: 'boolean', default: false },
                },
            },
            GuiaInput: {
                type: 'object',
                required: ['nome', 'contacto', 'email', 'idiomasFalados'],
                properties: {
                    nome: { type: 'string', example: 'Mariana Neves' },
                    contacto: { type: 'string', example: '911222333' },
                    email: { type: 'string', format: 'email', example: 'mariana@lisbonwhisper.pt' },
                    idiomasFalados: { type: 'string', example: 'português; inglês; francês' },
                },
            },
            AvaliacaoInput: {
                type: 'object',
                required: ['id_roteiro', 'avaliacao_roteiro'],
                properties: {
                    id_roteiro: { type: 'integer', example: 1 },
                    avaliacao_roteiro: { type: 'integer', minimum: 1, maximum: 10, example: 9 },
                    comentario: { type: 'string', nullable: true, example: 'Guia fantástico!' },
                },
            },
            ReservaInput: {
                type: 'object',
                required: ['id_guia', 'id_roteiro', 'data_inicio', 'data_fim', 'n_pessoas'],
                properties: {
                    id_users: { type: 'integer', description: 'Apenas Admin pode indicar outro utilizador' },
                    id_guia: { type: 'integer', example: 1 },
                    id_roteiro: { type: 'integer', example: 1 },
                    data_inicio: { type: 'string', format: 'date-time', example: '2026-12-15T09:00:00Z' },
                    data_fim: { type: 'string', format: 'date-time', example: '2026-12-15T12:00:00Z' },
                    n_pessoas: { type: 'integer', minimum: 1, maximum: 100, example: 4 },
                    observacoes: { type: 'string', nullable: true, example: 'Grupo em português' },
                    participantesIds: { type: 'array', items: { type: 'integer' } },
                },
            },
            UserInput: {
                type: 'object',
                required: ['nome', 'email', 'contacto', 'password'],
                properties: {
                    nome: { type: 'string', example: 'Admin Teste' },
                    email: { type: 'string', format: 'email', example: 'admin@lisbonwhisper.pt' },
                    contacto: { type: 'string', example: '910000001' },
                    password: { type: 'string', example: '1234' },
                    role: { type: 'integer', enum: [0, 1, 2], default: 0 },
                },
            },
        },
    },
    tags: [
        { name: 'Sistema', description: 'Estado da API e ligação à base de dados' },
        { name: 'Autenticação', description: 'Login, registo e sessão JWT' },
        { name: 'Dashboard', description: 'KPIs e estatísticas agregadas (Admin)' },
        { name: 'Tipos de Roteiro', description: 'Categorias de roteiros' },
        { name: 'Roteiros', description: 'Catálogo de roteiros e gestão de paragens ordenadas' },
        { name: 'Pontos', description: 'Pontos de interesse georreferenciados' },
        { name: 'Guias', description: 'Gestão de guias turísticos' },
        { name: 'Reservas', description: 'Marcações de visitas guiadas e progresso' },
        { name: 'Avaliações', description: 'Notas (1–10) e comentários sobre roteiros' },
        { name: 'Utilizadores', description: 'Gestão de contas e perfis' },
    ],
    paths: {
        '/api/health': {
            get: {
                tags: ['Sistema'],
                summary: 'Verifica a ligação à base de dados MySQL',
                responses: { '200': { description: 'Base de dados operacional' }, '500': { description: 'Erro de ligação' } },
            },
        },
        '/api/auth/login': {
            post: {
                tags: ['Autenticação'],
                summary: 'Inicia sessão e devolve token JWT',
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } } },
                responses: { '200': { description: 'Autenticado com sucesso' }, '401': { description: 'Credenciais inválidas' } },
            },
        },
        '/api/auth/register': {
            post: {
                tags: ['Autenticação'],
                summary: 'Regista uma nova conta de cliente',
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } } } },
                responses: { '201': { description: 'Conta criada' }, '409': { description: 'Email ou contacto já registado' } },
            },
        },
        '/api/auth/me': {
            get: {
                tags: ['Autenticação'],
                summary: 'Obtém o perfil do utilizador autenticado',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Dados do utilizador' }, '401': { description: 'Não autenticado' } },
            },
            put: {
                tags: ['Autenticação'],
                summary: 'Atualiza os dados (e opcionalmente a password) do utilizador autenticado',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateProfileRequest' } } },
                },
                responses: {
                    '200': { description: 'Dados atualizados + novo token JWT' },
                    '400': { description: 'Dados inválidos' },
                    '401': { description: 'Não autenticado ou password atual incorreta' },
                    '409': { description: 'Email ou contacto já utilizado por outra conta' },
                },
            },
        },
        '/api/dashboard/stats': {
            get: {
                tags: ['Dashboard'],
                summary: 'Estatísticas globais para o Dashboard de Admin',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'KPIs, top roteiros, distribuição e atividade recente' }, '403': { description: 'Apenas Admin' } },
            },
        },
        '/api/tipos-roteiro': {
            get: { tags: ['Tipos de Roteiro'], summary: 'Lista todos os tipos de roteiro', responses: { '200': { description: 'Lista de tipos' } } },
            post: {
                tags: ['Tipos de Roteiro'],
                summary: 'Cria um novo tipo de roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/TipoRoteiroInput' } } } },
                responses: { '201': { description: 'Criado' } },
            },
        },
        '/api/tipos-roteiro/{id}': {
            get: {
                tags: ['Tipos de Roteiro'],
                summary: 'Obtém um tipo de roteiro por ID',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Detalhes do tipo' }, '404': { description: 'Não encontrado' } },
            },
            put: {
                tags: ['Tipos de Roteiro'],
                summary: 'Atualiza um tipo de roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/TipoRoteiroInput' } } } },
                responses: { '200': { description: 'Atualizado' } },
            },
            delete: {
                tags: ['Tipos de Roteiro'],
                summary: 'Elimina um tipo de roteiro sem roteiros associados (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Eliminado' }, '409': { description: 'Tipo ainda em uso' } },
            },
        },
        '/api/roteiros': {
            get: {
                tags: ['Roteiros'],
                summary: 'Lista roteiros com filtros opcionais e média de avaliações',
                parameters: [
                    { name: 'tipo', in: 'query', schema: { type: 'integer' } },
                    { name: 'q', in: 'query', schema: { type: 'string' } },
                ],
                responses: { '200': { description: 'Lista de roteiros' } },
            },
            post: {
                tags: ['Roteiros'],
                summary: 'Cria um roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RoteiroInput' } } } },
                responses: { '201': { description: 'Criado' } },
            },
        },
        '/api/roteiros/{id}': {
            get: {
                tags: ['Roteiros'],
                summary: 'Detalhes completos de um roteiro (paragens ordenadas + avaliações)',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Detalhes do roteiro' }, '404': { description: 'Não encontrado' } },
            },
            put: {
                tags: ['Roteiros'],
                summary: 'Atualiza um roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RoteiroInput' } } } },
                responses: { '200': { description: 'Atualizado' } },
            },
            delete: {
                tags: ['Roteiros'],
                summary: 'Elimina um roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Eliminado' } },
            },
        },
        '/api/roteiros/{id}/pontos': {
            post: {
                tags: ['Roteiros'],
                summary: 'Adiciona um ponto de interesse ao roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['id_ponto'],
                                properties: { id_ponto: { type: 'integer' }, ordem: { type: 'integer' } },
                            },
                        },
                    },
                },
                responses: { '201': { description: 'Paragem associada' } },
            },
        },
        '/api/roteiros/{id}/pontos/{roteiroPontoId}': {
            delete: {
                tags: ['Roteiros'],
                summary: 'Remove uma paragem do roteiro (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                    { name: 'roteiroPontoId', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: { '204': { description: 'Paragem removida' } },
            },
        },
        '/api/pontos': {
            get: {
                tags: ['Pontos'],
                summary: 'Lista pontos de interesse',
                parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }],
                responses: { '200': { description: 'Lista de pontos' } },
            },
            post: {
                tags: ['Pontos'],
                summary: 'Cria um ponto de interesse (Admin)',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PontoInput' } } } },
                responses: { '201': { description: 'Criado' } },
            },
        },
        '/api/pontos/{id}': {
            get: {
                tags: ['Pontos'],
                summary: 'Obtém ponto por ID',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Ponto encontrado' } },
            },
            put: {
                tags: ['Pontos'],
                summary: 'Atualiza ponto (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PontoInput' } } } },
                responses: { '200': { description: 'Atualizado' } },
            },
            delete: {
                tags: ['Pontos'],
                summary: 'Elimina ponto (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Eliminado' } },
            },
        },
        '/api/guias': {
            get: {
                tags: ['Guias'],
                summary: 'Lista guias turísticos (suporta ?q= e ?idioma=)',
                parameters: [
                    { name: 'q', in: 'query', schema: { type: 'string' } },
                    { name: 'idioma', in: 'query', schema: { type: 'string' } },
                ],
                responses: { '200': { description: 'Lista de guias' } },
            },
            post: {
                tags: ['Guias'],
                summary: 'Cria um guia (Admin)',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/GuiaInput' } } } },
                responses: { '201': { description: 'Criado' } },
            },
        },
        '/api/guias/{id}': {
            get: {
                tags: ['Guias'],
                summary: 'Obtém guia por ID',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Detalhes do guia' } },
            },
            put: {
                tags: ['Guias'],
                summary: 'Atualiza guia (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/GuiaInput' } } } },
                responses: { '200': { description: 'Atualizado' } },
            },
            delete: {
                tags: ['Guias'],
                summary: 'Elimina guia (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Eliminado' } },
            },
        },
        '/api/avaliacoes': {
            get: {
                tags: ['Avaliações'],
                summary: 'Lista avaliações (suporta ?roteiroId= e ?userId=)',
                parameters: [
                    { name: 'roteiroId', in: 'query', schema: { type: 'integer' } },
                    { name: 'userId', in: 'query', schema: { type: 'integer' } },
                ],
                responses: { '200': { description: 'Lista de avaliações' } },
            },
            post: {
                tags: ['Avaliações'],
                summary: 'Cria uma avaliação (utilizador autenticado)',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AvaliacaoInput' } } } },
                responses: { '201': { description: 'Avaliação criada' } },
            },
        },
        '/api/avaliacoes/{id}': {
            get: {
                tags: ['Avaliações'],
                summary: 'Obtém avaliação por ID',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Detalhes da avaliação' } },
            },
            put: {
                tags: ['Avaliações'],
                summary: 'Atualiza avaliação (Autor ou Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Atualizada' } },
            },
            delete: {
                tags: ['Avaliações'],
                summary: 'Elimina avaliação (Autor ou Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Eliminada' } },
            },
        },
        '/api/reservas': {
            get: {
                tags: ['Reservas'],
                summary: 'Lista reservas (Admin vê todas; Cliente vê apenas as suas)',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Lista de reservas' } },
            },
            post: {
                tags: ['Reservas'],
                summary: 'Cria uma nova reserva',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReservaInput' } } } },
                responses: { '201': { description: 'Reserva criada' } },
            },
        },
        '/api/reservas/{id}': {
            get: {
                tags: ['Reservas'],
                summary: 'Obtém reserva por ID',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Detalhes da reserva' } },
            },
            put: {
                tags: ['Reservas'],
                summary: 'Atualiza reserva (Autor ou Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReservaInput' } } } },
                responses: { '200': { description: 'Reserva atualizada' } },
            },
            delete: {
                tags: ['Reservas'],
                summary: 'Elimina reserva (Autor ou Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Reserva eliminada' } },
            },
        },
        '/api/reservas/{id}/progresso': {
            post: {
                tags: ['Reservas'],
                summary: 'Regista passagem por um ponto durante a reserva',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '201': { description: 'Progresso registado' } },
            },
        },
        '/api/users': {
            get: {
                tags: ['Utilizadores'],
                summary: 'Lista utilizadores (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: 'q', in: 'query', schema: { type: 'string' } },
                    { name: 'role', in: 'query', schema: { type: 'integer', enum: [0, 1, 2] } },
                ],
                responses: { '200': { description: 'Lista de utilizadores (sem password)' } },
            },
            post: {
                tags: ['Utilizadores'],
                summary: 'Cria utilizador (Admin)',
                security: [{ bearerAuth: [] }],
                requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UserInput' } } } },
                responses: { '201': { description: 'Utilizador criado' } },
            },
        },
        '/api/users/{id}': {
            get: {
                tags: ['Utilizadores'],
                summary: 'Obtém utilizador (próprio ou Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Detalhes do utilizador' } },
            },
            put: {
                tags: ['Utilizadores'],
                summary: 'Atualiza utilizador (próprio ou Admin; apenas Admin altera `role`)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Utilizador atualizado' } },
            },
            delete: {
                tags: ['Utilizadores'],
                summary: 'Elimina utilizador (Admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '204': { description: 'Utilizador eliminado' } },
            },
        },
    },
};
