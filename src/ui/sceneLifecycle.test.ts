import { expect, it } from 'vitest';
import { wireShutdown } from './sceneLifecycle';
import type Phaser from 'phaser';

it('cleans up once per scene visit without accumulating listeners', () => {
  let listeners: (() => void)[] = [];
  let calls = 0;
  const scene = {
    events: { once: (_event: string, callback: () => void) => listeners.push(callback) },
    shutdown: () => calls++,
  };
  for (let visit = 1; visit <= 5; visit++) {
    wireShutdown(scene as unknown as Phaser.Scene);
    const pending = listeners;
    listeners = [];
    pending.forEach(callback => callback());
    expect(calls).toBe(visit);
    expect(listeners).toHaveLength(0);
  }
});
