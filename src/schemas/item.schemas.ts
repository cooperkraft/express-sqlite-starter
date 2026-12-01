import { z } from 'zod';

export const idParams = z.object({ id: z.coerce.number().int().positive() });

export const createItemBody = z.object({
  name: z.string().trim().min(1),
  priceCents: z.number().int().nonnegative(), // money is integer cents, never floats
});
