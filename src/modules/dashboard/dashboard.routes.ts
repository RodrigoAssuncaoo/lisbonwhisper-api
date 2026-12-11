import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.middleware';
import { ROLES } from '../../utils/roles';
import * as controller from './dashboard.controller';

const router = Router();

// Estatísticas agregadas exclusivas para Administradores
router.get('/stats', requireAuth, requireRole(ROLES.ADMIN), controller.stats);

export default router;
