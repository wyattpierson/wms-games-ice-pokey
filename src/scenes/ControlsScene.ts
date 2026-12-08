import Phaser from 'phaser';
import {
  ACTION_SLOTS, BINDABLE_SLOTS, CONTROL_PRESETS, MOVE_SLOTS, PRESET_ORDER, SLOT_INFO,
  type BindableSlot, type PresetId,
} from '../config/bindings';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/rink';
import { domCodeToPhaserKey, formatKeyLabel, getSlotKeys } from '../core/controlsConfig';
import {
  applyControlPreset, getControlsProfile, rebindControlSlot, resetControlsToDefault,
} from '../state/controlsStore';
import { addRetroChrome, addRetroPanel } from '../ui/chrome';
import { TextButton } from '../ui/menu';
import { wireShutdown } from '../ui/sceneLifecycle';
import { FILL, FONT, THEME, hex } from '../ui/theme';

interface ControlsSceneData {
  returnTo?: string;
}

interface RowVisual {
  slot: BindableSlot;
  plate: Phaser.GameObjects.Rectangle;
  chipBg: Phaser.GameObjects.Rectangle;
  chipText: Phaser.GameObjects.Text;
  altText: Phaser.GameObjects.Text;
}

/**
 * Full-screen controls configuration: pick a built-in preset (Arrow Keys, WASD,
 * One-Handed) or click/press Enter on any action to bind a custom key.
 */
export class ControlsScene extends Phaser.Scene {
  private returnTo = 'TitleScene';
  private onKey: ((e: KeyboardEvent) => void) | null = null;
  private selectedIndex = 0;
  private listeningSlot: BindableSlot | null = null;
  private rows: RowVisual[] = [];
  private presetButtons = new Map<PresetId, TextButton>();
  private customBadge!: Phaser.GameObjects.Text;
  private presetSubtitle!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('ControlsScene');
  }

  init(data?: ControlsSceneData): void {
    this.returnTo = data?.returnTo || 'TitleScene';
    this.selectedIndex = 0;
    this.listeningSlot = null;
    this.rows = [];
    this.presetButtons.clear();
  }

  create(): void {
    wireShutdown(this);
    this.cameras.main.setBackgroundColor(FILL.background);
    addRetroChrome(this, THEME.BLUE);
    addRetroPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 1080, 588, THEME.BLUE, FILL.panel);

    this.add.text(GAME_WIDTH / 2, 68, 'CONTROLS', {
      fontFamily: FONT, fontSize: '28px', color: hex(THEME.GOLD), fontStyle: 'bold',
    }).setOrigin(0.5);

    this.presetSubtitle = this.add.text(GAME_WIDTH / 2, 98, '', {
      fontFamily: FONT, fontSize: '12px', color: hex(THEME.DIM),
    }).setOrigin(0.5);

    // Preset row
    const presetX = [190, 380, 580];
    PRESET_ORDER.forEach((id, i) => {
      const preset = CONTROL_PRESETS[id];
      const btn = new TextButton(this, presetX[i], 138, `[${i + 1}] ${preset.name}`, {
        size: 13,
        minWidth: 165,
        color: THEME.BLUE,
        onSelect: () => this.selectPreset(id),
      });
      this.presetButtons.set(id, btn);
    });

    this.customBadge = this.add.text(748, 138, 'CUSTOM', {
      fontFamily: FONT, fontSize: '12px', color: hex(THEME.GOLD), fontStyle: 'bold',
    }).setOrigin(0.5);

    new TextButton(this, 956, 138, 'RESET DEFAULT', {
      size: 13,
      minWidth: 170,
      color: THEME.GOLD,
      onSelect: () => {
        this.listeningSlot = null;
        resetControlsToDefault();
        this.refresh('Reset to default Arrow Keys controls.', THEME.GREEN);
      },
    });

    this.add.rectangle(GAME_WIDTH / 2, 168, 1000, 1, 0x34465a);

    // Left column: Movement + Fixed shortcuts
    this.add.text(98, 186, 'MOVEMENT & AIM', {
      fontFamily: FONT, fontSize: '13px', color: hex(THEME.GREEN), fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    MOVE_SLOTS.forEach((slot, idx) => this.buildRow(slot, 318, 224 + idx * 50, 456, idx));

    this.add.rectangle(318, 454, 456, 86, 0x102236, 1).setStrokeStyle(1, 0x32485c);
    this.add.text(106, 426, 'FIXED SHORTCUTS (RESERVED)', {
      fontFamily: FONT, fontSize: '11px', color: hex(THEME.BLUE), fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    this.add.text(106, 452, 'ESC: Pause / Back   ·   H: Toggle hints\nR: Retry drill      ·   TAB: Skip intro', {
      fontFamily: FONT, fontSize: '11px', color: hex(THEME.DIM), lineSpacing: 6,
    }).setOrigin(0, 0.5);

    // Right column: Actions
    this.add.text(586, 186, 'MATCH ACTIONS', {
      fontFamily: FONT, fontSize: '13px', color: hex(THEME.GOLD), fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    ACTION_SLOTS.forEach((slot, idx) => {
      this.buildRow(slot, 836, 224 + idx * 50, 512, MOVE_SLOTS.length + idx);
    });

    this.statusText = this.add.text(GAME_WIDTH / 2, 532, 'Click any key or press ENTER to rebind · Conflicts swap automatically', {
      fontFamily: FONT, fontSize: '12px', color: hex(THEME.BLUE),
    }).setOrigin(0.5);

    new TextButton(this, GAME_WIDTH / 2, 574, 'BACK  [ESC]', {
      size: 16,
      minWidth: 210,
      color: THEME.GREEN,
      onSelect: () => this.goBack(),
    });

    this.add.text(GAME_WIDTH / 2, 610, '↑ / ↓ / ← / → NAVIGATE  ·  ENTER / CLICK REBIND  ·  1–3 PRESETS  ·  ESC BACK', {
      fontFamily: FONT, fontSize: '11px', color: hex(THEME.DIM),
    }).setOrigin(0.5);

    this.onKey = (e: KeyboardEvent) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.onKey);
    this.refresh();
  }

  private buildRow(slot: BindableSlot, centerX: number, centerY: number, width: number, index: number): void {
    const info = SLOT_INFO[slot];
    const plate = this.add.rectangle(centerX, centerY, width, 42, FILL.plate, 1)
      .setStrokeStyle(1, THEME.DIM)
      .setInteractive({ useHandCursor: true });

    const leftX = centerX - width / 2 + 14;
    this.add.text(leftX, centerY - 7, info.label, {
      fontFamily: FONT, fontSize: '12px', color: hex(THEME.WHITE), fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    this.add.text(leftX, centerY + 10, info.description, {
      fontFamily: FONT, fontSize: '9px', color: hex(THEME.DIM),
    }).setOrigin(0, 0.5);

    const chipX = centerX + width / 2 - 58;
    const chipBg = this.add.rectangle(chipX, centerY, 96, 28, 0x0b1c2b, 1)
      .setStrokeStyle(2, THEME.GOLD)
      .setInteractive({ useHandCursor: true });
    const chipText = this.add.text(chipX, centerY, '', {
      fontFamily: FONT, fontSize: '12px', color: hex(THEME.GOLD), fontStyle: 'bold',
    }).setOrigin(0.5);
    const altText = this.add.text(chipX - 56, centerY - 7, '', {
      fontFamily: FONT, fontSize: '9px', color: hex(THEME.DIM),
    }).setOrigin(1, 0.5);

    const activate = () => {
      this.selectedIndex = index;
      if (this.listeningSlot === slot) {
        this.listeningSlot = null;
        this.refresh('Rebind cancelled.', THEME.DIM);
        return;
      }
      this.startListening(slot);
    };
    plate.on('pointerdown', activate);
    chipBg.on('pointerdown', activate);

    this.rows.push({ slot, plate, chipBg, chipText, altText });
  }

  private selectPreset(id: PresetId): void {
    this.listeningSlot = null;
    applyControlPreset(id);
    this.refresh(`Preset selected: ${CONTROL_PRESETS[id].name}`, THEME.GREEN);
  }

  private startListening(slot: BindableSlot): void {
    this.listeningSlot = slot;
    this.refresh(`Press a new key for ${SLOT_INFO[slot].label} (ESC cancels)...`, THEME.GOLD);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;

    if (this.listeningSlot) {
      e.preventDefault();
      if (e.code === 'Escape') {
        this.listeningSlot = null;
        this.refresh('Rebind cancelled.', THEME.DIM);
        return;
      }
      const phaserKey = domCodeToPhaserKey(e.code);
      if (!phaserKey) {
        this.refresh('Unsupported key. Choose a letter, number, arrow, SPACE, or SHIFT.', THEME.RED);
        return;
      }
      const target = this.listeningSlot;
      const result = rebindControlSlot(target, phaserKey);
      if (!result.ok) {
        this.refresh(result.error || 'Key cannot be bound.', THEME.RED);
        return;
      }
      this.listeningSlot = null;
      const keyLabel = formatKeyLabel(phaserKey);
      const msg = result.swappedWith
        ? `Bound ${SLOT_INFO[target].label} to ${keyLabel} (swapped with ${SLOT_INFO[result.swappedWith].label}).`
        : `Bound ${SLOT_INFO[target].label} to ${keyLabel}.`;
      this.refresh(msg, THEME.GREEN);
      return;
    }

    if (e.code === 'Escape') {
      this.goBack();
      return;
    }
    if (/^(Digit|Numpad)[1-3]$/.test(e.code)) {
      const idx = Number(e.code.slice(-1)) - 1;
      const id = PRESET_ORDER[idx];
      if (id) this.selectPreset(id);
      return;
    }

    const n = BINDABLE_SLOTS.length;
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.selectedIndex = (this.selectedIndex - 1 + n) % n;
        this.refresh();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.selectedIndex = (this.selectedIndex + 1) % n;
        this.refresh();
        break;
      case 'ArrowLeft':
      case 'KeyA':
        if (this.selectedIndex >= MOVE_SLOTS.length) {
          this.selectedIndex = Math.min(MOVE_SLOTS.length - 1, this.selectedIndex - MOVE_SLOTS.length);
          this.refresh();
        }
        break;
      case 'ArrowRight':
      case 'KeyD':
        if (this.selectedIndex < MOVE_SLOTS.length) {
          this.selectedIndex = Math.min(n - 1, this.selectedIndex + MOVE_SLOTS.length);
          this.refresh();
        }
        break;
      case 'Enter':
      case 'Space': {
        e.preventDefault();
        const row = this.rows[this.selectedIndex];
        if (row) this.startListening(row.slot);
        break;
      }
    }
  }

  private refresh(message?: string, messageColor: number = THEME.BLUE): void {
    const profile = getControlsProfile();
    for (const id of PRESET_ORDER) {
      const btn = this.presetButtons.get(id);
      const active = profile.preset === id;
      const idx = PRESET_ORDER.indexOf(id) + 1;
      btn?.setLabel(`[${idx}] ${CONTROL_PRESETS[id].name}`, active ? THEME.GREEN : THEME.BLUE);
    }

    this.customBadge.setVisible(profile.preset === 'custom');
    this.presetSubtitle.setText(
      profile.preset === 'custom'
        ? 'CUSTOM LAYOUT · Click any binding to change or choose a preset below'
        : CONTROL_PRESETS[profile.preset].subtitle.toUpperCase(),
    );

    this.rows.forEach((row, index) => {
      const keys = getSlotKeys(profile.bindings, row.slot);
      const listening = this.listeningSlot === row.slot;
      const selected = this.selectedIndex === index;

      row.plate.setFillStyle(selected ? FILL.plateHi : FILL.plate, 1);
      row.plate.setStrokeStyle(selected ? 2 : 1, listening ? THEME.GREEN : selected ? THEME.GOLD : THEME.DIM);

      row.chipBg.setStrokeStyle(2, listening ? THEME.GREEN : selected ? THEME.GOLD : THEME.BLUE);
      row.chipBg.setFillStyle(listening ? 0x16382b : 0x0b1c2b, 1);
      row.chipText.setText(listening ? 'PRESS KEY' : formatKeyLabel(keys[0] ?? ''));
      row.chipText.setColor(hex(listening ? THEME.GREEN : THEME.GOLD));
      row.altText.setText(!listening && keys.length > 1 ? `ALT: ${keys.slice(1).map(formatKeyLabel).join(',')}` : '');
    });

    if (message !== undefined) {
      this.statusText.setText(message).setColor(hex(messageColor));
    }
  }

  private goBack(): void {
    this.scene.start(this.returnTo);
  }

  shutdown(): void {
    if (this.onKey) window.removeEventListener('keydown', this.onKey);
    this.onKey = null;
  }
}
