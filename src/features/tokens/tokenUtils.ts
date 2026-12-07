import type { CourtType, DefenseKind, DefensePreset, Id, Play, Token, XY } from "../../app/types";
import { COURT_PADDING } from "../../constants/court";
import { TOKEN_RADIUS } from "./tokenGeometry";

export const DEFENSE_KINDS: readonly DefenseKind[] = ["X1", "X2", "X3", "X4", "X5"];

export const DEFENSE_PRESET_OPTIONS: ReadonlyArray<{ value: DefensePreset; label: string }> = [
  { value: "none", label: "No Defense" },
  { value: "man", label: "Man-to-Man" },
  { value: "2-3", label: "2-3 Zone" },
  { value: "1-3-1", label: "1-3-1 Zone" },
  { value: "3-2", label: "3-2 Zone" },
  { value: "1-2-2", label: "1-2-2 Zone" },
];

export const isDefenderKind = (kind: string): kind is DefenseKind =>
  kind === "X1" || kind === "X2" || kind === "X3" || kind === "X4" || kind === "X5";

export const isDefenderToken = (token: Pick<Token, "id" | "kind" | "team">): boolean =>
  token.team === "defense" || isDefenderKind(token.kind) || isDefenderKind(token.id);

export const isOffenseToken = (token: Pick<Token, "id" | "kind" | "team">): boolean =>
  !isDefenderToken(token);

export const makeDefenderToken = (kind: DefenseKind): Token => ({
  id: kind,
  kind,
  label: kind.slice(1),
  team: "defense",
});

export const findTokenByKind = (play: Play, kind: Token["kind"]): Token | undefined => {
  return play.tokens.find((token) => token.kind === kind);
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const getDefendedHoopPosition = (W: number, H: number, courtType: CourtType): XY => {
  const courtWidth = W - COURT_PADDING * 2;
  const courtHeight = H - COURT_PADDING * 2;
  if (courtType === "full") {
    const rightBaselineX = COURT_PADDING + courtWidth;
    return {
      x: rightBaselineX - courtWidth * 0.06,
      y: COURT_PADDING + courtHeight / 2,
    };
  }
  return {
    x: COURT_PADDING + courtWidth / 2,
    y: COURT_PADDING + courtWidth * 0.06,
  };
};

const clampToCourt = (pt: XY, W: number, H: number): XY => {
  const margin = COURT_PADDING + TOKEN_RADIUS;
  return {
    x: clamp(pt.x, margin, W - margin),
    y: clamp(pt.y, margin, H - margin),
  };
};

/**
 * Computes a basket-side guarding position for a defender matched up against an offensive player.
 */
export const guardPositionFor = (
  offensePos: XY,
  W: number,
  H: number,
  courtType: CourtType,
): XY => {
  const hoop = getDefendedHoopPosition(W, H, courtType);
  const dx = hoop.x - offensePos.x;
  const dy = hoop.y - offensePos.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    return clampToCourt({ x: offensePos.x, y: offensePos.y - 48 }, W, H);
  }
  const offset = Math.min(60, Math.max(36, dist * 0.35));
  return clampToCourt(
    {
      x: offensePos.x + (dx / dist) * offset,
      y: offensePos.y + (dy / dist) * offset,
    },
    W,
    H,
  );
};

const ZONE_RATIOS: Record<
  Exclude<DefensePreset, "none" | "man">,
  Record<CourtType, Record<DefenseKind, [number, number]>>
> = {
  "2-3": {
    half: {
      X1: [0.4, 0.56],
      X2: [0.6, 0.56],
      X3: [0.3, 0.28],
      X4: [0.7, 0.28],
      X5: [0.5, 0.24],
    },
    full: {
      X1: [0.7, 0.36],
      X2: [0.7, 0.64],
      X3: [0.86, 0.25],
      X4: [0.86, 0.75],
      X5: [0.88, 0.5],
    },
  },
  "1-3-1": {
    half: {
      X1: [0.5, 0.68],
      X2: [0.29, 0.46],
      X3: [0.71, 0.46],
      X4: [0.5, 0.44],
      X5: [0.5, 0.2],
    },
    full: {
      X1: [0.64, 0.5],
      X2: [0.76, 0.24],
      X3: [0.76, 0.76],
      X4: [0.78, 0.5],
      X5: [0.9, 0.5],
    },
  },
  "3-2": {
    half: {
      X1: [0.5, 0.64],
      X2: [0.3, 0.54],
      X3: [0.7, 0.54],
      X4: [0.38, 0.28],
      X5: [0.62, 0.28],
    },
    full: {
      X1: [0.66, 0.5],
      X2: [0.72, 0.26],
      X3: [0.72, 0.74],
      X4: [0.86, 0.36],
      X5: [0.86, 0.64],
    },
  },
  "1-2-2": {
    half: {
      X1: [0.5, 0.68],
      X2: [0.34, 0.48],
      X3: [0.66, 0.48],
      X4: [0.36, 0.24],
      X5: [0.64, 0.24],
    },
    full: {
      X1: [0.64, 0.5],
      X2: [0.76, 0.32],
      X3: [0.76, 0.68],
      X4: [0.88, 0.32],
      X5: [0.88, 0.68],
    },
  },
};

export const computeDefensePresetPositions = (
  preset: Exclude<DefensePreset, "none">,
  W: number,
  H: number,
  courtType: CourtType,
  currentTokens?: Record<Id, XY>,
): Record<DefenseKind, XY> => {
  if (preset === "man") {
    const fallbackZone = ZONE_RATIOS["2-3"][courtType];
    const result = {} as Record<DefenseKind, XY>;
    DEFENSE_KINDS.forEach((defKind, idx) => {
      const offenseId = `P${idx + 1}`;
      const offensePos = currentTokens?.[offenseId];
      if (offensePos) {
        result[defKind] = guardPositionFor(offensePos, W, H, courtType);
      } else {
        const [rx, ry] = fallbackZone[defKind];
        result[defKind] = { x: W * rx, y: H * ry };
      }
    });
    return result;
  }

  const ratios = ZONE_RATIOS[preset][courtType];
  const result = {} as Record<DefenseKind, XY>;
  for (const defKind of DEFENSE_KINDS) {
    const [rx, ry] = ratios[defKind];
    result[defKind] = { x: W * rx, y: H * ry };
  }
  return result;
};

export const defaultSingleDefenderPosition = (
  kind: DefenseKind,
  W: number,
  H: number,
  courtType: CourtType,
  currentTokens?: Record<Id, XY>,
): XY => {
  const index = Number(kind.slice(1));
  const offensePos = currentTokens?.[`P${index}`];
  if (offensePos) {
    return guardPositionFor(offensePos, W, H, courtType);
  }
  const [rx, ry] = ZONE_RATIOS["2-3"][courtType][kind];
  return { x: W * rx, y: H * ry };
};
