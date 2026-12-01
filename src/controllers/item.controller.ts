import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate';
import { createItemBody, idParams } from '../schemas/item.schemas';
import type { ItemService } from '../services/item.service';

// HTTP layer: read validated input, call the service, shape the response.
// Express 5 forwards thrown errors to errorHandler, so no try/catch needed.
export class ItemController {
  constructor(private readonly service: ItemService) {}

  list: RequestHandler = (_req, res) => {
    res.json(this.service.list());
  };

  get: RequestHandler = (req, res) => {
    const { id } = validated(req, idParams, 'params');
    res.json(this.service.get(id));
  };

  create: RequestHandler = (req, res) => {
    const input = validated(req, createItemBody, 'body');
    res.status(201).json(this.service.create(input));
  };
}
