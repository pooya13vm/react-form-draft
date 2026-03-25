import { describe, expect, it, vi } from 'vitest';

import { createLocalStorageAdapter } from '../src/storage/localStorageAdapter';

describe('createLocalStorageAdapter', () => {
  it('does not crash when window is unavailable', () => {
    const originalWindow = globalThis.window;

    vi.stubGlobal('window', undefined);

    try {
      const adapter = createLocalStorageAdapter();
      expect(adapter.isAvailable?.()).toBe(false);
      expect(adapter.getItem('draft:user')).toBeNull();
      expect(() => adapter.setItem('draft:user', 'value')).not.toThrow();
      expect(() => adapter.removeItem('draft:user')).not.toThrow();
    } finally {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('fails safely when localStorage methods throw', () => {
    const getItem = vi.fn(() => {
      throw new Error('blocked');
    });
    const setItem = vi.fn(() => {
      throw new Error('blocked');
    });
    const removeItem = vi.fn(() => {
      throw new Error('blocked');
    });

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem,
        setItem,
        removeItem,
      },
    });

    const adapter = createLocalStorageAdapter();

    expect(adapter.getItem('draft:user')).toBeNull();
    expect(() => adapter.setItem('draft:user', 'value')).not.toThrow();
    expect(() => adapter.removeItem('draft:user')).not.toThrow();
  });
});
