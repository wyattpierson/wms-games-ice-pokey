import Phaser from 'phaser';
import type { Action, MoveDir } from '../config/bindings';
import { getControlBindings } from '../state/controlsStore';
import { norm, v, type Vec2 } from '../core/vec2';

/** Reads the keyboard using the active bindings from controlsStore. */
export class Controls {
  private move!: Record<MoveDir, Phaser.Input.Keyboard.Key[]>;
  private actions!: Record<Action, Phaser.Input.Keyboard.Key[]>;

  constructor(private scene: Phaser.Scene) {
    this.reload();
  }

  /** Build Phaser Key objects from the current control profile. */
  reload(): void {
    const kb = this.scene.input.keyboard!;
    const { move, actions } = getControlBindings();
    this.move = {
      up: move.up.map((c) => kb.addKey(c)),
      down: move.down.map((c) => kb.addKey(c)),
      left: move.left.map((c) => kb.addKey(c)),
      right: move.right.map((c) => kb.addKey(c)),
    };
    this.actions = {
      bankPass: actions.bankPass.map((c) => kb.addKey(c)),
      pass: actions.pass.map((c) => kb.addKey(c)),
      shoot: actions.shoot.map((c) => kb.addKey(c)),
      spin: actions.spin.map((c) => kb.addKey(c)),
      crossover: actions.crossover.map((c) => kb.addKey(c)),
      deke: actions.deke.map((c) => kb.addKey(c)),
      mega: actions.mega.map((c) => kb.addKey(c)),
    };
  }

  /** Normalized input direction, or (0,0) when nothing is pressed. */
  direction(): Vec2 {
    const d = v();
    if (this.move.up.some((k) => k.isDown)) d.y -= 1;
    if (this.move.down.some((k) => k.isDown)) d.y += 1;
    if (this.move.left.some((k) => k.isDown)) d.x -= 1;
    if (this.move.right.some((k) => k.isDown)) d.x += 1;
    return norm(d);
  }

  justPressed(a: Action): boolean {
    return this.actions[a].some((k) => Phaser.Input.Keyboard.JustDown(k));
  }

  held(a: Action): boolean {
    return this.actions[a].some((k) => k.isDown);
  }

  clearEdges(): void {
    for (const keys of Object.values(this.actions)) for (const key of keys) {
      Phaser.Input.Keyboard.JustDown(key);
      Phaser.Input.Keyboard.JustUp(key);
    }
  }

  justReleased(a: Action): boolean {
    return this.actions[a].some((k) => Phaser.Input.Keyboard.JustUp(k));
  }
}
