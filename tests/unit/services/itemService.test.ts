import { describe, it, expect, vi } from 'vitest';
import { ItemService, type ItemStore } from '../../../src/services/item.service';
import type { Item } from '../../../src/models/item';

const widget: Item = { id: 1, name: 'Widget', priceCents: 100, createdAt: '2026-01-01 00:00:00' };

function mockStore(overrides: Partial<ItemStore> = {}): ItemStore {
  return { findAll: vi.fn(), findById: vi.fn(), create: vi.fn(), ...overrides };
}

describe('ItemService', () => {
  it('returns the item when it exists', () => {
    const service = new ItemService(mockStore({ findById: vi.fn().mockReturnValue(widget) }));
    expect(service.get(1)).toBe(widget);
  });

  it('throws a 404 when the item is missing', () => {
    const service = new ItemService(mockStore({ findById: vi.fn().mockReturnValue(undefined) }));
    expect(() => service.get(42)).toThrow(expect.objectContaining({ status: 404 }));
  });

  it('passes create input to the store', () => {
    const create = vi.fn().mockReturnValue(widget);
    new ItemService(mockStore({ create })).create({ name: 'Widget', priceCents: 100 });
    expect(create).toHaveBeenCalledWith({ name: 'Widget', priceCents: 100 });
  });
});
