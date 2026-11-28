import { GEAR, type Gear } from 'src/rules/keys';

/** Placeholder art for one Gear: shown on its Tile and in the panel (ADR-0001). */
export interface GearArt {
  readonly color: string;
  readonly symbol: string;
}

export const WATER_COLOR = '#2a9db5';

export const GEAR_ART: Readonly<Record<Gear, GearArt>> = {
  [GEAR.WATER]: { color: WATER_COLOR, symbol: '◎' },
};

/** Gear in the order the panel lists it. */
export const GEARS: readonly Gear[] = Object.values(GEAR);
