import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import { ROLES } from '../../utils/roles';
import * as controller from './guias.controller';
import { guiaSchema } from './guias.schema';

const router = Router();

router.get('/', controller.listar);
router.get('/:id', controller.obter);

router.post('/', requireAuth, requireRole(ROLES.ADMIN), validateBody(guiaSchema), controller.criar);
router.put('/:id', requireAuth, requireRole(ROLES.ADMIN), validateBody(guiaSchema), controller.atualizar);
router.delete('/:id', requireAuth, requireRole(ROLES.ADMIN), controller.eliminar);

export default router;
