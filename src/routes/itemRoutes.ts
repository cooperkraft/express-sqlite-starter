import { Router } from 'express';
import { validate } from '../middleware/validate';
import type { ItemController } from '../controllers/itemController';
import { createItemBody, idParams } from './itemSchemas';

export function itemRoutes(controller: ItemController): Router {
  const router = Router();
  router.get('/', controller.list);
  router.get('/:id', validate(idParams, 'params'), controller.get);
  router.post('/', validate(createItemBody), controller.create);
  return router;
}
