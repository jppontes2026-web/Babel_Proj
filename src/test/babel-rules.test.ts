import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_CODES,
  MAX_TOWER_BLOCKS,
  PUPPET_IDS,
  PUPPET_MAP,
  TOWER_SLOTS,
  getCrossLanguageTargets,
  isPuppetId,
  shouldAddTowerBlock,
  shouldResetRoomOnLeave,
  shouldTranslateForViewer,
  validateDisplayName,
  validateMessageText,
} from "@/lib/babel";

describe("Torre de Babel domain rules", () => {
  it("supports Portuguese as default language and 5 distinct colored puppets including frankenstein", () => {
    expect(DEFAULT_LANGUAGE).toBe("pt");
    expect(LANGUAGE_CODES).toContain("pt");
    expect(PUPPET_IDS).toEqual([
      "pierrot",
      "corvo",
      "dama",
      "relojoeiro",
      "frankenstein",
    ]);
    expect(isPuppetId("frankenstein")).toBe(true);
    const uniqueColors = new Set(PUPPET_IDS.map((id) => PUPPET_MAP[id].cssVar));
    expect(uniqueColors.size).toBe(5);
  });

  it("validates participant display names between 1 and 24 trimmed characters", () => {
    expect(validateDisplayName("").valid).toBe(false);
    expect(validateDisplayName("   ").valid).toBe(false);
    expect(validateDisplayName("A").valid).toBe(true);
    expect(validateDisplayName("123456789012345678901234").valid).toBe(true);
    expect(validateDisplayName("1234567890123456789012345").valid).toBe(false);
  });

  it("validates chat message text is non-empty and within 500 characters", () => {
    expect(validateMessageText("   ").valid).toBe(false);
    expect(validateMessageText("Olá mundo!").valid).toBe(true);
    expect(validateMessageText("a".repeat(501)).valid).toBe(false);
  });

  it("skips translation when source language equals viewer language", () => {
    expect(shouldTranslateForViewer("pt", "pt")).toBe(false);
    expect(shouldTranslateForViewer("pt", "ja")).toBe(true);
  });

  it("adds a tower block for any language and enforces the 60-block cap", () => {
    expect(getCrossLanguageTargets("pt", ["pt", "pt"])).toEqual([]);
    expect(shouldAddTowerBlock("pt", [], 0)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "pt"], 0)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "en", "ja"], 0)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "en"], MAX_TOWER_BLOCKS - 1)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "en"], MAX_TOWER_BLOCKS)).toBe(false);
  });

  it("defines 60 unique architectural tower block positions", () => {
    expect(TOWER_SLOTS).toHaveLength(60);
    expect(TOWER_SLOTS[0]?.position).toBe(1);
    expect(TOWER_SLOTS[59]?.position).toBe(60);
  });

  it("resets the room only when the last remaining participant leaves", () => {
    expect(shouldResetRoomOnLeave("p1", [])).toBe(true);
    expect(shouldResetRoomOnLeave("p1", ["p1"])).toBe(true);
    expect(shouldResetRoomOnLeave("p1", ["p1", "p2"])).toBe(false);
    expect(shouldResetRoomOnLeave("p1", ["p2"])).toBe(false);
  });
});