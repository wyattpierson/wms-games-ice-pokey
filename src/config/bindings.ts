/**
 * Keyboard binding definitions and built-in control presets.
 * Pure data — runtime active bindings are managed by src/state/controlsStore.ts.
 */

export type MoveDir = 'up' | 'down' | 'left' | 'right';
export type Action = 'pass' | 'bankPass' | 'shoot' | 'spin' | 'crossover' | 'deke' | 'mega';
export type BindableAction = Exclude<Action, 'crossover'>;
export type BindableSlot = MoveDir | BindableAction;

export type PresetId = 'arrows' | 'wasd' | 'oneHanded';
export type ControlPresetId = PresetId | 'custom';

export interface ControlBindings {
  move: Record<MoveDir, string[]>;
  actions: Record<Action, string[]>;
}

export interface ControlPreset {
  id: PresetId;
  name: string;
  subtitle: string;
  bindings: ControlBindings;
}

export const MOVE_SLOTS: readonly MoveDir[] = ['up', 'down', 'left', 'right'];
export const ACTION_SLOTS: readonly BindableAction[] = ['pass', 'bankPass', 'shoot', 'spin', 'deke', 'mega'];
export const BINDABLE_SLOTS: readonly BindableSlot[] = [...MOVE_SLOTS, ...ACTION_SLOTS];

export const SLOT_INFO: Record<BindableSlot, { label: string; description: string }> = {
  up: { label: 'SKATE UP', description: 'Move up · aim shot / bank pass high' },
  down: { label: 'SKATE DOWN', description: 'Move down · aim shot / bank pass low' },
  left: { label: 'SKATE LEFT', description: 'Move left' },
  right: { label: 'SKATE RIGHT', description: 'Move right' },
  pass: { label: 'PASS / SWITCH', description: 'Pass on offense · switch defender on defense' },
  bankPass: { label: 'BANK PASS', description: 'TM U-turn bank pass off top/bottom board' },
  shoot: { label: 'SHOOT / CHECK', description: 'Hold & release to shoot / one-timer · check on defense' },
  spin: { label: 'SPIN / PARRY', description: 'Spin juke on offense · counter Spin on defense' },
  deke: { label: 'DEKE / PARRY', description: 'Deke juke on offense · counter Deke on defense' },
  mega: { label: 'MEGA EVOLVE', description: 'Mega Evolve your fully evolved starter (if unlocked)' },
};

/** Keys reserved by menus, pause, training retries, or coach hint toggle. */
export const RESERVED_KEYS: Record<string, string> = {
  ESC: 'Pause / Back',
  TAB: 'Skip onboarding / Focus',
  H: 'Toggle first-match hints',
  R: 'Retry drill / Restart',
};

export const CONTROL_PRESETS: Record<PresetId, ControlPreset> = {
  arrows: {
    id: 'arrows',
    name: 'ARROW KEYS',
    subtitle: 'Default · right hand moves, left hand acts',
    bindings: {
      move: { up: ['UP'], down: ['DOWN'], left: ['LEFT'], right: ['RIGHT'] },
      actions: {
        pass: ['SPACE'],
        bankPass: ['B'],
        shoot: ['SHIFT', 'ENTER'],
        spin: ['E', 'J'],
        deke: ['F', 'K'],
        mega: ['M'],
        crossover: ['L'],
      },
    },
  },
  wasd: {
    id: 'wasd',
    name: 'WASD',
    subtitle: 'Left hand moves · right hand acts',
    bindings: {
      move: { up: ['W'], down: ['S'], left: ['A'], right: ['D'] },
      actions: {
        pass: ['SPACE'],
        bankPass: ['L'],
        shoot: ['ENTER', 'SHIFT'],
        spin: ['J'],
        deke: ['K'],
        mega: ['M'],
        crossover: ['U'],
      },
    },
  },
  oneHanded: {
    id: 'oneHanded',
    name: 'ONE-HANDED',
    subtitle: 'Left-hand only · all controls clustered around WASD',
    bindings: {
      move: { up: ['W'], down: ['S'], left: ['A'], right: ['D'] },
      actions: {
        pass: ['SPACE'],
        bankPass: ['F'],
        shoot: ['SHIFT'],
        spin: ['Q'],
        deke: ['E'],
        mega: ['X'],
        crossover: ['C'],
      },
    },
  },
};

export const PRESET_ORDER: readonly PresetId[] = ['arrows', 'wasd', 'oneHanded'];
export const DEFAULT_PRESET_ID: PresetId = 'arrows';

/** Default static exports kept for baseline tests and pure references. */
export const ACTION_KEYS: Record<Action, string[]> = CONTROL_PRESETS.arrows.bindings.actions;
export const MOVE_KEYS: Record<MoveDir, string[]> = CONTROL_PRESETS.arrows.bindings.move;
