/**
 * Persistent keyboard control profile and preset selection.
 * Deliberately stored separately from campaign/run saves so controls work from the title screen.
 */
import {
  CONTROL_PRESETS, DEFAULT_PRESET_ID,
  type BindableSlot, type ControlBindings, type ControlPresetId, type PresetId,
} from '../config/bindings';
import {
  cloneBindings, primaryKeyLabel, rebindSlot, sanitizeControls,
  type ControlsSnapshot, type RebindResult,
} from '../core/controlsConfig';

export const CONTROLS_STORAGE_KEY = 'ice-pokey:controls:v1';

function load(): ControlsSnapshot {
  try {
    const raw = JSON.parse(localStorage.getItem(CONTROLS_STORAGE_KEY) || 'null');
    return sanitizeControls(raw);
  } catch {
    return { preset: DEFAULT_PRESET_ID, bindings: cloneBindings(CONTROL_PRESETS[DEFAULT_PRESET_ID].bindings) };
  }
}

let state: ControlsSnapshot = load();

function save(): void {
  try {
    localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(state));
  } catch { /* storage may be unavailable or blocked */ }
}

export function getControlsProfile(): ControlsSnapshot {
  return { preset: state.preset, bindings: cloneBindings(state.bindings) };
}

export function getControlBindings(): ControlBindings {
  return cloneBindings(state.bindings);
}

export function getControlPreset(): ControlPresetId {
  return state.preset;
}

export function applyControlPreset(preset: PresetId): ControlsSnapshot {
  state = { preset, bindings: cloneBindings(CONTROL_PRESETS[preset].bindings) };
  save();
  return getControlsProfile();
}

export function rebindControlSlot(slot: BindableSlot, phaserKey: string): RebindResult {
  const result = rebindSlot(state.bindings, slot, phaserKey);
  if (!result.ok) return result;
  state = { preset: result.preset, bindings: result.bindings };
  save();
  return { ...result, bindings: cloneBindings(state.bindings) };
}

export function resetControlsToDefault(): ControlsSnapshot {
  return applyControlPreset(DEFAULT_PRESET_ID);
}

export function getPrimaryKeyLabel(slot: BindableSlot): string {
  return primaryKeyLabel(state.bindings, slot);
}
