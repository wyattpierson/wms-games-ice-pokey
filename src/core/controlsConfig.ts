/**
 * Pure control-binding helpers: cloning, key validation, DOM-event mapping,
 * conflict-safe rebinding, and dynamic UI label formatting (no Phaser).
 */
import {
  BINDABLE_SLOTS, CONTROL_PRESETS, DEFAULT_PRESET_ID, MOVE_SLOTS, PRESET_ORDER, RESERVED_KEYS,
  type BindableSlot, type ControlBindings, type ControlPresetId, type MoveDir, type PresetId,
} from '../config/bindings';

export const ALLOWED_KEY_NAMES = new Set<string>([
  'BACKSPACE', 'ENTER', 'SHIFT', 'CTRL', 'ALT', 'SPACE',
  'PAGE_UP', 'PAGE_DOWN', 'END', 'HOME', 'LEFT', 'UP', 'RIGHT', 'DOWN', 'INSERT', 'DELETE',
  'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
  'NUMPAD_ZERO', 'NUMPAD_ONE', 'NUMPAD_TWO', 'NUMPAD_THREE', 'NUMPAD_FOUR',
  'NUMPAD_FIVE', 'NUMPAD_SIX', 'NUMPAD_SEVEN', 'NUMPAD_EIGHT', 'NUMPAD_NINE',
  'NUMPAD_ADD', 'NUMPAD_SUBTRACT',
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
  'SEMICOLON', 'PLUS', 'COMMA', 'MINUS', 'PERIOD', 'FORWARD_SLASH', 'BACK_SLASH',
  'QUOTES', 'BACKTICK', 'OPEN_BRACKET', 'CLOSED_BRACKET',
  'ESC', 'TAB',
]);

const CODE_TO_PHASER: Record<string, string> = {
  Backspace: 'BACKSPACE',
  Tab: 'TAB',
  Enter: 'ENTER',
  NumpadEnter: 'ENTER',
  ShiftLeft: 'SHIFT',
  ShiftRight: 'SHIFT',
  ControlLeft: 'CTRL',
  ControlRight: 'CTRL',
  AltLeft: 'ALT',
  AltRight: 'ALT',
  Space: 'SPACE',
  Escape: 'ESC',
  PageUp: 'PAGE_UP',
  PageDown: 'PAGE_DOWN',
  End: 'END',
  Home: 'HOME',
  ArrowLeft: 'LEFT',
  ArrowUp: 'UP',
  ArrowRight: 'RIGHT',
  ArrowDown: 'DOWN',
  Insert: 'INSERT',
  Delete: 'DELETE',
  Digit0: 'ZERO',
  Digit1: 'ONE',
  Digit2: 'TWO',
  Digit3: 'THREE',
  Digit4: 'FOUR',
  Digit5: 'FIVE',
  Digit6: 'SIX',
  Digit7: 'SEVEN',
  Digit8: 'EIGHT',
  Digit9: 'NINE',
  Numpad0: 'NUMPAD_ZERO',
  Numpad1: 'NUMPAD_ONE',
  Numpad2: 'NUMPAD_TWO',
  Numpad3: 'NUMPAD_THREE',
  Numpad4: 'NUMPAD_FOUR',
  Numpad5: 'NUMPAD_FIVE',
  Numpad6: 'NUMPAD_SIX',
  Numpad7: 'NUMPAD_SEVEN',
  Numpad8: 'NUMPAD_EIGHT',
  Numpad9: 'NUMPAD_NINE',
  NumpadAdd: 'NUMPAD_ADD',
  NumpadSubtract: 'NUMPAD_SUBTRACT',
  Semicolon: 'SEMICOLON',
  Equal: 'PLUS',
  Comma: 'COMMA',
  Minus: 'MINUS',
  Period: 'PERIOD',
  Slash: 'FORWARD_SLASH',
  Backslash: 'BACK_SLASH',
  Quote: 'QUOTES',
  Backquote: 'BACKTICK',
  BracketLeft: 'OPEN_BRACKET',
  BracketRight: 'CLOSED_BRACKET',
};

const KEY_LABELS: Record<string, string> = {
  UP: '↑',
  DOWN: '↓',
  LEFT: '←',
  RIGHT: '→',
  ZERO: '0',
  ONE: '1',
  TWO: '2',
  THREE: '3',
  FOUR: '4',
  FIVE: '5',
  SIX: '6',
  SEVEN: '7',
  EIGHT: '8',
  NINE: '9',
  NUMPAD_ZERO: 'NUM0',
  NUMPAD_ONE: 'NUM1',
  NUMPAD_TWO: 'NUM2',
  NUMPAD_THREE: 'NUM3',
  NUMPAD_FOUR: 'NUM4',
  NUMPAD_FIVE: 'NUM5',
  NUMPAD_SIX: 'NUM6',
  NUMPAD_SEVEN: 'NUM7',
  NUMPAD_EIGHT: 'NUM8',
  NUMPAD_NINE: 'NUM9',
  NUMPAD_ADD: 'NUM+',
  NUMPAD_SUBTRACT: 'NUM-',
  PAGE_UP: 'PGUP',
  PAGE_DOWN: 'PGDN',
  BACKSPACE: 'BKSP',
  SEMICOLON: ';',
  PLUS: '=',
  COMMA: ',',
  MINUS: '-',
  PERIOD: '.',
  FORWARD_SLASH: '/',
  BACK_SLASH: '\\',
  QUOTES: "'",
  BACKTICK: '`',
  OPEN_BRACKET: '[',
  CLOSED_BRACKET: ']',
};

export function cloneBindings(b: ControlBindings): ControlBindings {
  return {
    move: {
      up: [...b.move.up],
      down: [...b.move.down],
      left: [...b.move.left],
      right: [...b.move.right],
    },
    actions: {
      pass: [...b.actions.pass],
      bankPass: [...b.actions.bankPass],
      shoot: [...b.actions.shoot],
      spin: [...b.actions.spin],
      deke: [...b.actions.deke],
      mega: [...b.actions.mega],
      crossover: [...b.actions.crossover],
    },
  };
}

export function isPresetId(id: unknown): id is PresetId {
  return typeof id === 'string' && (PRESET_ORDER as readonly string[]).includes(id);
}

export function isValidBindKey(key: unknown): key is string {
  return typeof key === 'string' && ALLOWED_KEY_NAMES.has(key) && !(key in RESERVED_KEYS);
}

export function getSlotKeys(bindings: ControlBindings, slot: BindableSlot): string[] {
  if ((MOVE_SLOTS as readonly string[]).includes(slot)) return bindings.move[slot as MoveDir];
  return bindings.actions[slot as Exclude<BindableSlot, MoveDir>];
}

export function setSlotKeys(bindings: ControlBindings, slot: BindableSlot, keys: string[]): void {
  if ((MOVE_SLOTS as readonly string[]).includes(slot)) bindings.move[slot as MoveDir] = keys;
  else bindings.actions[slot as Exclude<BindableSlot, MoveDir>] = keys;
}

/** Convert a browser KeyboardEvent.code into a Phaser KeyCodes string, or null if unsupported. */
export function domCodeToPhaserKey(code: string): string | null {
  if (/^Key([A-Z])$/.test(code)) return code.slice(3);
  if (/^F([1-9]|1[0-2])$/.test(code)) return code;
  return CODE_TO_PHASER[code] ?? null;
}

export function formatKeyLabel(key: string): string {
  return KEY_LABELS[key] ?? key;
}

export function primaryKey(bindings: ControlBindings, slot: BindableSlot): string {
  return getSlotKeys(bindings, slot)[0] ?? '';
}

export function primaryKeyLabel(bindings: ControlBindings, slot: BindableSlot): string {
  const k = primaryKey(bindings, slot);
  return k ? formatKeyLabel(k) : '?';
}

export function shootKeysLabel(bindings: ControlBindings): string {
  const keys = bindings.actions.shoot.filter(Boolean).map(formatKeyLabel);
  if (keys.length <= 1) return keys[0] ?? '?';
  return `${keys[0]} or ${keys[1]}`;
}

export function moveSchemeLabel(bindings: ControlBindings): string {
  const m = bindings.move;
  if (m.up[0] === 'UP' && m.down[0] === 'DOWN' && m.left[0] === 'LEFT' && m.right[0] === 'RIGHT') return 'ARROW KEYS';
  if (m.up[0] === 'W' && m.down[0] === 'S' && m.left[0] === 'A' && m.right[0] === 'D') return 'WASD';
  return `${primaryKeyLabel(bindings, 'up')}/${primaryKeyLabel(bindings, 'left')}/${primaryKeyLabel(bindings, 'down')}/${primaryKeyLabel(bindings, 'right')}`;
}

export function verticalAimLabel(bindings: ControlBindings): string {
  const up = primaryKeyLabel(bindings, 'up');
  const down = primaryKeyLabel(bindings, 'down');
  return `${up} / ${down}`;
}

export interface RebindResult {
  ok: boolean;
  bindings: ControlBindings;
  preset: ControlPresetId;
  swappedWith?: BindableSlot;
  error?: string;
}

/**
 * Assign `phaserKey` as the primary binding for `target`.
 * Rejects reserved/invalid keys; swaps primary keys if another bindable slot already uses it.
 */
export function rebindSlot(
  current: ControlBindings,
  target: BindableSlot,
  phaserKey: string,
): RebindResult {
  if (!ALLOWED_KEY_NAMES.has(phaserKey)) {
    return { ok: false, bindings: current, preset: 'custom', error: 'That key cannot be bound.' };
  }
  if (phaserKey in RESERVED_KEYS) {
    return { ok: false, bindings: current, preset: 'custom', error: `${formatKeyLabel(phaserKey)} is reserved (${RESERVED_KEYS[phaserKey]}).` };
  }

  const next = cloneBindings(current);
  const previousPrimary = primaryKey(next, target);
  if (previousPrimary === phaserKey) {
    return { ok: true, bindings: next, preset: detectPreset(next) };
  }

  let swappedWith: BindableSlot | undefined;
  for (const other of BINDABLE_SLOTS) {
    if (other === target) continue;
    const keys = getSlotKeys(next, other);
    if (keys[0] === phaserKey) {
      swappedWith = other;
      setSlotKeys(next, other, previousPrimary ? [previousPrimary] : keys);
    } else if (keys.includes(phaserKey)) {
      // Drop conflicting alternate key from other slot so one press never fires two actions.
      const filtered = keys.filter(k => k !== phaserKey);
      setSlotKeys(next, other, filtered.length ? filtered : keys);
    }
  }

  setSlotKeys(next, target, [phaserKey]);
  return { ok: true, bindings: next, preset: detectPreset(next), swappedWith };
}

export function detectPreset(bindings: ControlBindings): ControlPresetId {
  for (const id of PRESET_ORDER) {
    const preset = CONTROL_PRESETS[id].bindings;
    const matches = BINDABLE_SLOTS.every(slot => {
      const a = getSlotKeys(bindings, slot);
      const b = getSlotKeys(preset, slot);
      return a.length === b.length && a.every((k, i) => k === b[i]);
    });
    if (matches) return id;
  }
  return 'custom';
}

export interface ControlsSnapshot {
  preset: ControlPresetId;
  bindings: ControlBindings;
}

export function sanitizeControls(raw: unknown): ControlsSnapshot {
  const defaults = CONTROL_PRESETS[DEFAULT_PRESET_ID].bindings;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { preset: DEFAULT_PRESET_ID, bindings: cloneBindings(defaults) };
  }
  const obj = raw as Record<string, unknown>;
  if (isPresetId(obj.preset) && (!obj.bindings || typeof obj.bindings !== 'object')) {
    return { preset: obj.preset, bindings: cloneBindings(CONTROL_PRESETS[obj.preset].bindings) };
  }

  const basePreset: PresetId = isPresetId(obj.preset) ? obj.preset : DEFAULT_PRESET_ID;
  const fallback = CONTROL_PRESETS[basePreset].bindings;
  const next = cloneBindings(fallback);
  const rawBindings = obj.bindings as Record<string, unknown> | undefined;
  const rawMove = rawBindings?.move as Record<string, unknown> | undefined;
  const rawActions = rawBindings?.actions as Record<string, unknown> | undefined;

  for (const dir of MOVE_SLOTS) {
    const candidate = rawMove?.[dir];
    if (Array.isArray(candidate)) {
      const valid = candidate.filter(isValidBindKey);
      if (valid.length > 0) next.move[dir] = [...new Set(valid)];
    }
  }
  for (const action of ['pass', 'bankPass', 'shoot', 'spin', 'deke', 'mega'] as const) {
    const candidate = rawActions?.[action];
    if (Array.isArray(candidate)) {
      const valid = candidate.filter(isValidBindKey);
      if (valid.length > 0) next.actions[action] = [...new Set(valid)];
    }
  }

  // Deduplicate primary keys across bindable slots so a corrupted save can't collapse two slots.
  const seenPrimary = new Set<string>();
  for (const slot of BINDABLE_SLOTS) {
    const keys = getSlotKeys(next, slot);
    if (seenPrimary.has(keys[0])) {
      return { preset: basePreset, bindings: cloneBindings(fallback) };
    }
    seenPrimary.add(keys[0]);
  }

  return { preset: detectPreset(next), bindings: next };
}
