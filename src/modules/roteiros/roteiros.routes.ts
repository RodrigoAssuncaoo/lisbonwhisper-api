import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import { ROLES } from '../../utils/roles';
import * as controller from './roteiros.controller';
import {
    adicionarPontoSchema,
    atualizarRoteiroSchema,
    criarRoteiroSchema,
} from './roteiros.schema';

const router = Router();

// Leitura pública do catálogo de roteiros
router.get('/', controller.listar);
router.get('/:id', controller.obter);

// Gestão administrativa de roteiros (criação exige mín. 2 pontos: inicial e final)
router.post(
    '/',
    requireAuth,
    requireRole(ROLES.ADMIN),
    validateBody(criarRoteiroSchema),
    controller.criar
);
router.put(
    '/:id',
    requireAuth,
    requireRole(ROLES.ADMIN),
    validateBody(atualizarRoteiroSchema),
    controller.atualizar
);
router.delete('/:id', requireAuth, requireRole(ROLES.ADMIN), controller.eliminar);

router.post(
    '/:id/pontos',
    requireAuth,
    requireRole(ROLES.ADMIN),
    validateBody(adicionarPontoSchema),
    controller.adicionarPonto
);
router.delete(
    '/:id/pontos/:roteiroPontoId',
    requireAuth,
    requireRole(ROLES.ADMIN),
    controller.removerPonto
);

export default router;
