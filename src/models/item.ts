import type { z } from 'zod';
import type { createItemBody } from '../schemas/item.schemas';

export interface Item {
  id: number;
  name: string;
  priceCents: number;
  createdAt: string;
}

export type NewItem = z.infer<typeof createItemBody>;
