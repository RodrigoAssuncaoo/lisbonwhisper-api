import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './auth.controller';
import { atualizarPerfilSchema, loginSchema, registerSchema } from './auth.schema';

const router = Router();

// Endpoints públicos de autenticação
router.post('/login', validateBody(loginSchema), controller.login);
router.post('/register', validateBody(registerSchema), controller.register);

// Endpoints protegidos para consultar e atualizar os próprios dados do utilizador
router.get('/me', requireAuth, controller.me);
router.put('/me', requireAuth, validateBody(atualizarPerfilSchema), controller.atualizarMe);

export default router;
