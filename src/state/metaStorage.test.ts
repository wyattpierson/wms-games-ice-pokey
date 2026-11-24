import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
async function load(raw: string | null, blocked = false) {
  vi.resetModules();
  const data = new Map([['ice-pokey:meta:v1', raw]]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => { if (blocked) throw Error('blocked'); return data.get(key) ?? null; },
    setItem: (key: string, value: string) => { if (blocked) throw Error('blocked'); data.set(key, value); },
  });
  return import('./metaStore');
}
it('fills partial nested XP and preserves older progression through awards', async () => {
  const store = await load(JSON.stringify({ starter: 'gible', starterXp: { larvitar: 8 }, currency: 20,
    flags: ['story-year-1-boss-coastal', 'story-year-1-island-coastal'], unlocked: ['mega-band'] }));
  expect(store.getMeta().starterXp).toEqual({ larvitar: 8, gible: 0, bagon: 0 });
  expect(store.getMeta().zoneBossWins.coastal).toBe(1);
  expect(store.getMeta().everEnteredZones).toContain('coastal');
  store.awardMatch(true);
  expect(Number.isFinite(store.getMeta().starterXp.gible)).toBe(true);
  expect(store.getMeta().currency).toBe(23);
  expect(store.getMeta().unlocked).toContain('mega-band');
});
it('normalizes malformed fields and rejects malformed brackets', async () => {
  const store = await load(JSON.stringify({ starter: 'missing', currency: '20', starterXp: { gible: -4 },
    flags: [null, 'valid'], story: { catastrophe: 'yes' }, bracket: { rounds: [null, null, null, null] } }));
  expect(store.getMeta()).toMatchObject({ starter: null, currency: 0, starterXp: { gible: 0 },
    flags: ['valid'], story: { catastrophe: false }, bracket: null });
});
it.each(['{broken', 'null', '[]'])('recovers from invalid storage: %s', async raw => {
  const store = await load(raw);
  expect(store.getMeta().currency).toBe(0);
  expect(() => store.getMeta()).not.toThrow();
});
it('keeps playing when storage reads and writes are blocked', async () => {
  const store = await load(null, true);
  expect(() => store.chooseStarter('bagon')).not.toThrow();
  expect(() => store.awardMatch(true)).not.toThrow();
  expect(store.getMeta().starter).toBe('bagon');
});

it('retains valid brackets and nested progression after saving and reloading', async () => {
  const bracket = { year: 3, completed: 2, rivalUpgraded: true,
    rounds: [16, 8, 4, 2].map(length => Array.from({ length }, (_, i) => `team-${i}`)) };
  const store = await load(JSON.stringify({ starter: 'bagon', bracket, seasonYear: 3,
    story: { towerVisited: true }, islandResources: { coastal: 2 } }));
  store.awardMatch(true);
  const xp = store.getMeta().starterXp.bagon;
  vi.resetModules();
  const reloaded = await import('./metaStore');
  expect(reloaded.getMeta()).toMatchObject({ bracket, starterXp: { bagon: xp },
    story: { towerVisited: true }, islandResources: { coastal: 2 } });
});
