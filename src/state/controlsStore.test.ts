import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function loadStore(raw: string | null, blocked = false) {
  vi.resetModules();
  const data = new Map<string, string>();
  if (raw !== null) data.set('ice-pokey:controls:v1', raw);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => {
      if (blocked) throw Error('blocked');
      return data.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (blocked) throw Error('blocked');
      data.set(key, value);
    },
  });
  return { store: await import('./controlsStore'), data };
}

describe('controlsStore', () => {
  it('defaults to the arrow-keys preset when storage is empty or malformed', async () => {
    const empty = await loadStore(null);
    expect(empty.store.getControlPreset()).toBe('arrows');
    expect(empty.store.getControlBindings().move.up).toEqual(['UP']);

    const corrupt = await loadStore('{not-json');
    expect(corrupt.store.getControlPreset()).toBe('arrows');
    expect(corrupt.store.getPrimaryKeyLabel('spin')).toBe('E');
  });

  it('persists preset switches and custom rebinds across module reloads', async () => {
    const { store, data } = await loadStore(null);
    store.applyControlPreset('oneHanded');
    expect(store.getControlPreset()).toBe('oneHanded');
    expect(store.getPrimaryKeyLabel('spin')).toBe('Q');

    const res = store.rebindControlSlot('spin', 'Z');
    expect(res.ok).toBe(true);
    expect(store.getControlPreset()).toBe('custom');
    expect(store.getPrimaryKeyLabel('spin')).toBe('Z');

    const savedRaw = data.get('ice-pokey:controls:v1') ?? null;
    expect(savedRaw).toBeTruthy();

    const reloaded = await loadStore(savedRaw);
    expect(reloaded.store.getControlPreset()).toBe('custom');
    expect(reloaded.store.getPrimaryKeyLabel('spin')).toBe('Z');
    expect(reloaded.store.getPrimaryKeyLabel('up')).toBe('W');
  });

  it('keeps functioning in memory when storage reads and writes are blocked', async () => {
    const { store } = await loadStore(null, true);
    expect(store.getControlPreset()).toBe('arrows');
    expect(() => store.applyControlPreset('wasd')).not.toThrow();
    expect(store.getControlPreset()).toBe('wasd');
    expect(() => store.rebindControlSlot('mega', 'P')).not.toThrow();
    expect(store.getPrimaryKeyLabel('mega')).toBe('P');
  });
});
