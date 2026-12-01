// Domain type used above the repository. Money is integer cents.
export interface Item {
  id: number;
  name: string;
  priceCents: number;
  createdAt: string;
}

export type NewItem = Pick<Item, 'name' | 'priceCents'>;
