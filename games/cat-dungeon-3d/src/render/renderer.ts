import type { BattleEvent, BattleSnapshot } from '../core/types.js';

/**
 * Pluggable rendering contract.
 * Phase 1 uses Canvas2DRenderer; Phase 2 swaps in ThreeJs3DRenderer
 * without modifying src/core/.
 */
export interface IRenderer {
  mount(container: HTMLElement): void;
  resize(): void;
  render(snapshot: BattleSnapshot, events: BattleEvent[], dt: number): void;
  dispose(): void;
}
