import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import { ROLES } from '../../utils/roles';
import * as controller from './tipos-roteiro.controller';
import { tipoRoteiroSchema } from './tipos-roteiro.schema';

const router = Router();

// Leitura pública
router.get('/', controller.listar);
router.get('/:id', controller.obter);

// Escrita reservada a Administradores
router.post('/', requireAuth, requireRole(ROLES.ADMIN), validateBody(tipoRoteiroSchema), controller.criar);
router.put('/:id', requireAuth, requireRole(ROLES.ADMIN), validateBody(tipoRoteiroSchema), controller.atualizar);
router.delete('/:id', requireAuth, requireRole(ROLES.ADMIN), controller.eliminar);

export default router;
