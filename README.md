# Lisbon Whisper API & Dashboard de Administração

Projeto desenvolvido no âmbito da unidade curricular de **Integração de Sistemas** — API REST completa em **Node.js**, **Express**, **TypeScript**, **Prisma ORM** (MySQL), validação com **Zod**, autenticação **JWT + bcrypt**, documentação interativa **Swagger/OpenAPI** e um **Dashboard de Administração** integrado.

---

## Funcionalidades Principais

- **API REST modular** com 9 módulos de domínio (`auth`, `dashboard`, `tipos-roteiro`, `roteiros`, `pontos`, `guias`, `reservas`, `avaliacoes`, `users`).
- **Autenticação e Autorização por Perfil (RBAC)** com tokens JWT (`Bearer`) e palavras-passe encriptadas com `bcrypt`:
  - `0` — **Cliente**
  - `1` — **Administrador**
  - `2` — **Guia**
- **Validação rigorosa** de todos os payloads com **Zod** e tratamento centralizado de erros (incluindo códigos Prisma `P2002`, `P2025`, `P2003`).
- **Dashboard de Administração integrado** (`http://localhost:3000/`):
  - Login administrativo protegido por JWT (`role === 1`) + indicador em tempo real do estado do MySQL (`/api/health`).
  - **Visão Geral** com KPIs globais, gráfico de distribuição por categoria, top roteiros avaliados e atividade recente.
  - **Gestão CRUD completa** de Roteiros (incluindo **gestão de paragens ordenadas**), Tipos de Roteiro, Pontos de Interesse, Guias, Reservas, Moderação de Avaliações e Utilizadores.
- **Documentação Interativa OpenAPI/Swagger** em `http://localhost:3000/api/docs`.
- **Testes automatizados** com **Vitest + Supertest** (`npm test`).

---

## Arquitetura e Estrutura de Pastas

```text
lisbonwhisper-api/
├── lisbonwhisper.sql              # Dump MySQL v2.0 melhorado (FKs completas, email UNIQUE, ordem, bcrypt)
├── prisma/
│   ├── schema.prisma              # Schema relacional Prisma sincronizado com o MySQL
│   └── hash-passwords.ts          # Script utilitário para encriptar passwords em texto simples
├── src/
│   ├── server.ts                  # Ponto de entrada HTTP (arranca Express na porta configurada)
│   ├── app.ts                     # Registo de middlewares, Swagger, static files e routers
│   ├── config/
│   │   ├── env.ts                 # Variáveis de ambiente tipadas (.env)
│   │   └── prisma.ts              # Singleton do PrismaClient
│   ├── docs/
│   │   └── openapi.ts             # Especificação OpenAPI 3.0.3 (Swagger UI em /api/docs)
│   ├── middlewares/
│   │   ├── auth.middleware.ts     # requireAuth (JWT) e requireRole (RBAC)
│   │   ├── validate.middleware.ts # Validação de payloads com Zod
│   │   └── error.middleware.ts    # Tratamento global uniforme de erros
│   ├── utils/
│   │   ├── appError.ts            # Classe de erro operacional com status HTTP
│   │   ├── jwt.ts                 # Geração e validação de tokens JWT
│   │   ├── parseId.ts             # Conversão/validação segura de IDs nas rotas
│   │   └── roles.ts               # Constantes e etiquetas de perfis (0, 1, 2)
│   ├── types/
│   │   └── express.d.ts           # Tipagem de `req.user` no Express
│   ├── modules/
│   │   ├── auth/                  # Login, registo e perfil atual (/api/auth)
│   │   ├── dashboard/             # Estatísticas e KPIs agregados (/api/dashboard/stats)
│   │   ├── tipos-roteiro/         # CRUD de categorias (/api/tipos-roteiro)
│   │   ├── roteiros/              # CRUD de roteiros + paragens ordenadas (/api/roteiros)
│   │   ├── pontos/                # CRUD de pontos georreferenciados (/api/pontos)
│   │   ├── guias/                 # CRUD de guias turísticos (/api/guias)
│   │   ├── reservas/              # Gestão de reservas + progresso (/api/reservas)
│   │   ├── avaliacoes/            # Avaliações 1–10 e moderação (/api/avaliacoes)
│   │   └── users/                 # Gestão de utilizadores sem expor password (/api/users)
│   └── public/                    # Dashboard de Administração (HTML/CSS/JS)
│       ├── login.html
│       ├── login.js
│       ├── index.html
│       ├── dashboard.js
│       └── style.css
├── tests/
│   └── api.test.ts                # Testes automatizados (Vitest + Supertest)
├── .env.example                   # Modelo de variáveis de ambiente
├── package.json
└── tsconfig.json
```

Cada módulo em `src/modules/<recurso>/` segue uma separação limpa em 4 ficheiros:
- **`*.schema.ts`**: esquemas de validação **Zod** e tipos TypeScript inferidos.
- **`*.service.ts`**: regras de negócio e queries **Prisma ORM** (independente do HTTP).
- **`*.controller.ts`**: extrai parâmetros do `req`, chama o serviço e envia a resposta `res`.
- **`*.routes.ts`**: liga URLs, middlewares (`requireAuth`, `requireRole`, `validateBody`) e controllers.

---

## Base de Dados (`lisbonwhisper.sql`)

O ficheiro `lisbonwhisper.sql` inclui o esquema relacional melhorado com todos os dados de Lisboa já populados:
- Removida a coluna `id_preco` em `roteiro_compras` (fora do âmbito do projeto).
- Adicionada restrição `UNIQUE` em `users.email`.
- Palavras-passe de demonstração (`1234`) já pré-encriptadas com `bcrypt`.
- `guias.contacto` alterado para `VARCHAR(15)` (alinhado com `users.contacto`).
- Todos os IDs uniformizados para `INT UNSIGNED` com **Foreign Keys** completas (`ON DELETE CASCADE`/`RESTRICT`).
- Adicionada coluna `ordem` em `roteiro_pontos` para definir a sequência de paragens de cada roteiro.
- `avaliacoes` com `NOT NULL` em `user_id`, `id_roteiro`, `avaliacao_roteiro` e coluna `created_at`.

---

## Como Instalar e Executar

### 1. Instalar dependências
```bash
npm install
```

### 2. Importar a base de dados no MySQL
Importa o ficheiro `lisbonwhisper.sql` através do **phpMyAdmin**, **MySQL Workbench** ou linha de comandos:
```bash
mysql -u root -p < lisbonwhisper.sql
```

### 3. Configurar o `.env`
Copia o modelo `.env.example` para `.env` e ajusta as tuas credenciais MySQL:
```bash
cp .env.example .env
```

```env
DATABASE_URL="mysql://root:TUA_PASSWORD@localhost:3306/integracao_lisbonwhisper"
PORT=3000
JWT_SECRET="altera-esta-chave-secreta"
JWT_EXPIRES_IN="8h"
```

### 4. Gerar o Prisma Client e iniciar o servidor
```bash
npm run prisma:generate
npm run dev
```

Depois abre no browser:
- **Dashboard de Administração:** `http://localhost:3000/`
- **Documentação Swagger (interativa):** `http://localhost:3000/api/docs`
- **Health Check:** `http://localhost:3000/api/health`

### Conta de Administrador (BD de demonstração)
- **Email:** `joao.silva@gmail.com`
- **Password:** `1234`
- **Role:** `1` (Administrador)

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Arranca API + Dashboard em modo desenvolvimento (`tsx watch`) |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Executa a versão compilada (`node dist/server.js`) |
| `npm test` | Corre a suite de testes automatizados (`vitest run`) |
| `npm run prisma:generate` | Regenera o Prisma Client a partir de `prisma/schema.prisma` |
| `npm run prisma:pull` | Atualiza `prisma/schema.prisma` a partir do MySQL |
| `npm run hash-passwords` | Encripta com `bcrypt` quaisquer passwords em texto simples na tabela `users` |

---

## Resumo dos Endpoints da API

> Para testar todos os endpoints diretamente no browser com exemplos de payloads, abre **`/api/docs`**.

| Módulo | Endpoints | Permissões |
| :--- | :--- | :--- |
| **Sistema** | `GET /api`, `GET /api/health`, `GET /api/docs` | Público |
| **Autenticação** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/me` | Público (`/me` requer JWT) |
| **Dashboard** | `GET /api/dashboard/stats` | Admin |
| **Tipos de Roteiro** | `GET /api/tipos-roteiro`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | Leitura pública · Escrita Admin |
| **Roteiros** | `GET /api/roteiros`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /:id/pontos`, `DELETE /:id/pontos/:roteiroPontoId` | Leitura pública · Escrita Admin |
| **Pontos** | `GET /api/pontos`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | Leitura pública · Escrita Admin |
| **Guias** | `GET /api/guias`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | Leitura pública · Escrita Admin |
| **Avaliações** | `GET /api/avaliacoes`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | Leitura pública · Criar JWT · Editar/Apagar Autor ou Admin |
| **Reservas** | `GET /api/reservas`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /:id/progresso` | JWT (Admin vê tudo; Cliente vê apenas as suas) |
| **Utilizadores** | `GET /api/users`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | Admin (próprio pode consultar/editar o seu perfil) |
