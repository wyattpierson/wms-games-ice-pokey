import { describe, expect, it } from 'vitest';
import { CONTROL_PRESETS, PRESET_ORDER } from '../config/bindings';
import {
  detectPreset, domCodeToPhaserKey, formatKeyLabel, rebindSlot, sanitizeControls,
} from './controlsConfig';

describe('controlsConfig', () => {
  it('defines distinct primary keys for every built-in preset without reserved collisions', () => {
    for (const id of PRESET_ORDER) {
      const b = CONTROL_PRESETS[id].bindings;
      const primaries = [
        b.move.up[0], b.move.down[0], b.move.left[0], b.move.right[0],
        b.actions.pass[0], b.actions.bankPass[0], b.actions.shoot[0],
        b.actions.spin[0], b.actions.deke[0], b.actions.mega[0],
      ];
      expect(new Set(primaries).size).toBe(primaries.length);
      expect(detectPreset(b)).toBe(id);
    }
  });

  it('maps DOM codes and formats readable labels', () => {
    expect(domCodeToPhaserKey('ArrowUp')).toBe('UP');
    expect(domCodeToPhaserKey('KeyQ')).toBe('Q');
    expect(domCodeToPhaserKey('ShiftLeft')).toBe('SHIFT');
    expect(domCodeToPhaserKey('Space')).toBe('SPACE');
    expect(domCodeToPhaserKey('Escape')).toBe('ESC');
    expect(formatKeyLabel('UP')).toBe('↑');
    expect(formatKeyLabel('FORWARD_SLASH')).toBe('/');
  });

  it('rejects reserved keys and swaps conflicting primary bindings cleanly', () => {
    const base = CONTROL_PRESETS.arrows.bindings;
    const reserved = rebindSlot(base, 'spin', 'ESC');
    expect(reserved.ok).toBe(false);
    expect(reserved.error).toContain('reserved');

    const swapped = rebindSlot(base, 'spin', 'SPACE');
    expect(swapped.ok).toBe(true);
    expect(swapped.swappedWith).toBe('pass');
    expect(swapped.bindings.actions.spin).toEqual(['SPACE']);
    expect(swapped.bindings.actions.pass).toEqual(['E']);
    expect(swapped.preset).toBe('custom');
  });

  it('removes conflicting alternate keys when rebinding another slot', () => {
    const base = CONTROL_PRESETS.arrows.bindings;
    // ENTER is shoot's alternate in the arrows preset.
    const rebound = rebindSlot(base, 'mega', 'ENTER');
    expect(rebound.ok).toBe(true);
    expect(rebound.swappedWith).toBeUndefined();
    expect(rebound.bindings.actions.mega).toEqual(['ENTER']);
    expect(rebound.bindings.actions.shoot).toEqual(['SHIFT']);
  });

  it('sanitizes malformed or duplicate saved bindings back to safe defaults', () => {
    expect(sanitizeControls(null).preset).toBe('arrows');
    expect(sanitizeControls({ preset: 'wasd' }).preset).toBe('wasd');
    const duplicate = sanitizeControls({
      preset: 'custom',
      bindings: {
        move: { up: ['W'], down: ['W'], left: ['A'], right: ['D'] },
        actions: {},
      },
    });
    expect(duplicate.preset).toBe('arrows');
  });
});
