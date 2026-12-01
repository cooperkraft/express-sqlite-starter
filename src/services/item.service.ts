import { notFound } from '../errors/http.error';
import type { Item, NewItem } from '../models/item';

// The slice of the repository this service needs. Tests pass a mock of it.
export interface ItemStore {
  findAll(): Item[];
  findById(id: number): Item | undefined;
  create(input: NewItem): Item;
}

// Business rules. No HTTP, no SQL.
export class ItemService {
  constructor(private readonly items: ItemStore) {}

  list(): Item[] {
    return this.items.findAll();
  }

  get(id: number): Item {
    const item = this.items.findById(id);
    if (!item) throw notFound(`Item ${id} not found`);
    return item;
  }

  create(input: NewItem): Item {
    return this.items.create(input);
  }
}
