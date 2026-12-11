import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import { ROLES } from '../../utils/roles';
import * as controller from './users.controller';
import { atualizarUserSchema, criarUserSchema } from './users.schema';

const router = Router();

router.use(requireAuth);

// Listagem, criação e eliminação reservadas a Administradores
router.get('/', requireRole(ROLES.ADMIN), controller.listar);
router.post('/', requireRole(ROLES.ADMIN), validateBody(criarUserSchema), controller.criar);
router.delete('/:id', requireRole(ROLES.ADMIN), controller.eliminar);

// Consulta e atualização permitidas ao próprio utilizador ou Admin
router.get('/:id', controller.obter);
router.put('/:id', validateBody(atualizarUserSchema), controller.atualizar);

export default router;
