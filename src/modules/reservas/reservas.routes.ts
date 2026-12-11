import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './reservas.controller';
import { progressoPontoSchema, reservaSchema } from './reservas.schema';

const router = Router();

// Todas as operações de reservas exigem autenticação
router.use(requireAuth);

router.get('/', controller.listar);
router.get('/:id', controller.obter);
router.post('/', validateBody(reservaSchema), controller.criar);
router.put('/:id', validateBody(reservaSchema), controller.atualizar);
router.delete('/:id', controller.eliminar);
router.post('/:id/progresso', validateBody(progressoPontoSchema), controller.registarProgresso);

export default router;
