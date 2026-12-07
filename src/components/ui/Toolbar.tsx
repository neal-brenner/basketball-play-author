import React from "react";
import { usePlayStore } from "../../app/store";
import type { DefensePreset, Token } from "../../app/types";
import {
  DEFENSE_KINDS,
  DEFENSE_PRESET_OPTIONS,
  isDefenderToken,
  isOffenseToken,
} from "../../features/tokens/tokenUtils";

const EMPTY_TOKENS: Token[] = [];

const controlSelectStyle: React.CSSProperties = {
  background: "#0b1220",
  color: "#e5e7eb",
  border: "1px solid #374151",
  borderRadius: 6,
  padding: "4px 6px",
  fontSize: 13,
};

const Toolbar: React.FC = () => {
  const courtType = usePlayStore((s) => s.courtType);
  const setCourtType = usePlayStore((s) => s.setCourtType);
  const tokens = usePlayStore((s) => s.play?.tokens ?? EMPTY_TOKENS);
  const defensePreset = usePlayStore((s) => s.defensePreset);
  const applyDefensePreset = usePlayStore((s) => s.applyDefensePreset);
  const addDefender = usePlayStore((s) => s.addDefender);
  const clearDefenders = usePlayStore((s) => s.clearDefenders);
  const possessionId = usePlayStore((s) => {
    const play = s.play;
    if (!play) return null;
    const frame = s.currentFrame();
    return frame?.possession ?? play.possession ?? null;
  });
  const setPossession = usePlayStore((s) => s.setPossession);

  const offenseTokens = React.useMemo(() => tokens.filter(isOffenseToken), [tokens]);
  const defenderCount = React.useMemo(() => tokens.filter(isDefenderToken).length, [tokens]);
  const maxDefenders = DEFENSE_KINDS.length;

  const handlePossessionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    setPossession(value ? value : null);
  };

  const handleDefensePresetChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value as DefensePreset | "custom";
    if (value === "custom") return;
    applyDefensePreset(value);
  };

  const possessionValue = possessionId ?? "";
  const selectDefenseValue =
    defenderCount > 0 && defensePreset === "none" ? "custom" : defensePreset;

  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap" }}>
      <div style={{ display: "flex", gap: 6, alignItems: "center", color: "#cbd5e1", fontSize: 13 }}>
        <span>Defense</span>
        <select
          aria-label="Defense formation"
          value={selectDefenseValue}
          onChange={handleDefensePresetChange}
          style={{ ...controlSelectStyle, minWidth: 124 }}
        >
          {selectDefenseValue === "custom" && (
            <option value="custom" disabled>
              Custom ({defenderCount}X)
            </option>
          )}
          {DEFENSE_PRESET_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => addDefender()}
          disabled={defenderCount >= maxDefenders}
          title={
            defenderCount >= maxDefenders
              ? "All 5 defenders are on the court"
              : "Add an individual defender (X)"
          }
          style={{
            padding: "4px 8px",
            borderRadius: 6,
            border: "1px solid #7f1d1d",
            background: defenderCount >= maxDefenders ? "#111827" : "#450a0a",
            color: "#fca5a5",
            fontSize: 13,
            fontWeight: 600,
            opacity: defenderCount >= maxDefenders ? 0.5 : 1,
            cursor: defenderCount >= maxDefenders ? "not-allowed" : "pointer",
          }}
        >
          + X
        </button>
        {defenderCount > 0 && (
          <button
            type="button"
            onClick={clearDefenders}
            title="Remove all defenders from the diagram"
            style={{
              padding: "4px 8px",
              borderRadius: 6,
              border: "1px solid #374151",
              background: "#0b1220",
              color: "#cbd5e1",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Clear X
          </button>
        )}
      </div>

      <div style={{ display: "flex", gap: 6, alignItems: "center", color: "#cbd5e1", fontSize: 13 }}>
        <span>Ball Handler</span>
        <select
          value={possessionValue}
          onChange={handlePossessionChange}
          style={{ ...controlSelectStyle, minWidth: 120 }}
        >
          <option value="">-- Choose Player --</option>
          {offenseTokens.map((token) => (
            <option key={token.id} value={token.id}>
              {token.label}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", gap: 6, alignItems: "center", color: "#cbd5e1", fontSize: 13 }}>
        <span>Court</span>
        <select
          value={courtType}
          onChange={(e) => setCourtType(e.target.value as typeof courtType)}
          style={controlSelectStyle}
        >
          <option value="half">Half Court</option>
          <option value="full">Full Court</option>
        </select>
      </div>
    </div>
  );
};

export default Toolbar;
