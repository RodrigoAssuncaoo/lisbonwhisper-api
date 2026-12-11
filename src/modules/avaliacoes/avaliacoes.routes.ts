import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './avaliacoes.controller';
import { atualizarAvaliacaoSchema, criarAvaliacaoSchema } from './avaliacoes.schema';

const router = Router();

router.get('/', controller.listar);
router.get('/:id', controller.obter);

// Qualquer utilizador autenticado pode avaliar; edição/remoção restrita ao autor ou Admin
router.post('/', requireAuth, validateBody(criarAvaliacaoSchema), controller.criar);
router.put('/:id', requireAuth, validateBody(atualizarAvaliacaoSchema), controller.atualizar);
router.delete('/:id', requireAuth, controller.eliminar);

export default router;
