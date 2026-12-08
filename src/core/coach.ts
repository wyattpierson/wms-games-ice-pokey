import { CONTROL_PRESETS, type ControlBindings } from '../config/bindings';
import { moveSchemeLabel, primaryKeyLabel, verticalAimLabel } from './controlsConfig';

export interface CoachContext {
  carrying: boolean;
  charging: boolean;
  pressure: number;
  incomingPass: boolean;
  enemyMove: 'spin' | 'deke' | null;
  closeCarrier: boolean;
}

function buildHints(bindings: ControlBindings) {
  const move = moveSchemeLabel(bindings);
  const aim = verticalAimLabel(bindings);
  const pass = primaryKeyLabel(bindings, 'pass');
  const shoot = primaryKeyLabel(bindings, 'shoot');
  const spin = primaryKeyLabel(bindings, 'spin');
  const deke = primaryKeyLabel(bindings, 'deke');
  return {
    move: `${move} move · Follow the gold arrow above your Pokémon. Your goal is on the RIGHT.`,
    possession: `${pass} passes to a partner. Control follows the pass—keep moving with the receiver.`,
    charge: `${aim} aims while charging. Release ${shoot} when the goalie’s gold ring pulses.`,
    pressure: `Pressure is building! ${pass} passes to safety; ${spin} spins and ${deke} dekes away from defenders.`,
    defense: `Without the puck, ${pass} switches defenders. Follow the gold arrow to find your Pokémon.`,
    check: `${shoot} plants a check. Meet the carrier in your blue ring to bump them and add pressure.`,
    spin: `Incoming SPIN: stand in front and press ${spin} when the orange ring pulses.`,
    deke: `Incoming DEKE: stand in front and press ${deke} when the yellow diamond pulses.`,
    receive: `A pass is arriving! Press ${shoot} as the cyan ring closes to fire an instant one-timer.`,
  } as const;
}

type HintId = keyof ReturnType<typeof buildHints>;
export interface CoachHint { id: HintId; text: string }

/** Read-only coaching: never consumes gameplay inputs or changes the simulation. */
export class ContextCoach {
  private seen: Set<string>;
  private elapsed = 0;
  private nextAt = 0;
  private until = 0;
  private current: CoachHint | null = null;
  private hints: ReturnType<typeof buildHints>;
  constructor(
    seen: readonly string[] = [],
    private readonly onShown: (id: string) => void = () => {},
    bindings: ControlBindings = CONTROL_PRESETS.arrows.bindings,
  ) {
    this.seen = new Set(seen);
    this.hints = buildHints(bindings);
  }
  private relevant(id: HintId, c: CoachContext): boolean {
    switch (id) {
      case 'move': return true;
      case 'possession': return c.carrying && !c.charging;
      case 'charge': return c.carrying && c.charging;
      case 'pressure': return c.carrying && c.pressure > 0.35;
      case 'defense': return !c.carrying && !c.incomingPass;
      case 'check': return !c.carrying && c.closeCarrier && !c.enemyMove && !c.incomingPass;
      case 'spin': case 'deke': return !c.carrying && c.enemyMove === id;
      case 'receive': return c.incomingPass;
    }
  }
  update(c: CoachContext, dt: number): CoachHint | null {
    this.elapsed += dt;
    if (this.current && (this.elapsed >= this.until || !this.relevant(this.current.id, c))) this.current = null;
    const urgent: HintId[] = ['pressure', 'spin', 'deke', 'receive'];
    const immediate = urgent.find(id => !this.seen.has(id) && this.relevant(id, c));
    const candidates: HintId[] = ['move', 'charge', 'check', 'possession', 'defense'];
    const id = immediate ?? (!this.current && this.elapsed >= this.nextAt
      ? candidates.find(id => !this.seen.has(id) && this.relevant(id, c)) : undefined);
    if (id) {
      this.current = { id, text: this.hints[id] };
      this.seen.add(id);
      this.onShown(id);
      this.until = this.elapsed + 6;
      this.nextAt = this.until + 3;
    }
    return this.current;
  }
}
