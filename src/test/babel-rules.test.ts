import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_CODES,
  MAX_TOWER_BLOCKS,
  PUPPET_IDS,
  PUPPET_MAP,
  TOWER_SLOTS,
<<<<<<< HEAD
  clearSavedParticipant,
  computeParticipantScores,
  computeWinner,
  getCrossLanguageTargets,
  isPuppetId,
  loadSavedParticipant,
  saveParticipant,
  shouldAddTowerBlock,
  shouldResetRoomOnJoin,
=======
  getCrossLanguageTargets,
  isPuppetId,
  shouldAddTowerBlock,
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  shouldResetRoomOnLeave,
  shouldTranslateForViewer,
  validateDisplayName,
  validateMessageText,
<<<<<<< HEAD
  type ParticipantSession,
  type TowerBlock,
} from "@/lib/babel";

describe("Torre de Babel domain rules", () => {
  it("supports Portuguese as default language and 4 distinct colored puppets", () => {
=======
} from "@/lib/babel";

describe("Torre de Babel domain rules", () => {
  it("supports Portuguese as default language and 5 distinct colored puppets including frankenstein", () => {
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
    expect(DEFAULT_LANGUAGE).toBe("pt");
    expect(LANGUAGE_CODES).toContain("pt");
    expect(PUPPET_IDS).toEqual([
      "pierrot",
      "corvo",
      "dama",
      "relojoeiro",
<<<<<<< HEAD
    ]);
    expect(isPuppetId("frankenstein")).toBe(false);
    const uniqueColors = new Set(PUPPET_IDS.map((id) => PUPPET_MAP[id].cssVar));
    expect(uniqueColors.size).toBe(4);
=======
      "frankenstein",
    ]);
    expect(isPuppetId("frankenstein")).toBe(true);
    const uniqueColors = new Set(PUPPET_IDS.map((id) => PUPPET_MAP[id].cssVar));
    expect(uniqueColors.size).toBe(5);
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD

  it("resets stale room data on join only when no other participant is online", () => {
    expect(shouldResetRoomOnJoin([])).toBe(true);
    expect(shouldResetRoomOnJoin(["p1"])).toBe(false);
  });

  it("stores participant session per tab in sessionStorage", () => {
    window.sessionStorage.clear();

    const session: ParticipantSession = {
      id: "00000000-0000-0000-0000-000000000010",
      room_id: "00000000-0000-0000-0000-000000000001",
      display_name: "Clara",
      language: "pt",
      puppet: "pierrot",
      joined_at: "2026-12-04T14:50:00.000Z",
    };

    saveParticipant(session);
    expect(window.sessionStorage.getItem("torre_de_babel_participant_v1")).not.toBeNull();
    expect(loadSavedParticipant()).toEqual(session);

    clearSavedParticipant();
    expect(loadSavedParticipant()).toBeNull();
  });

  it("computes per-participant scores and determines the winner at 60 blocks", () => {
    const p1: ParticipantSession = {
      id: "p1",
      room_id: "r1",
      display_name: "Ana",
      language: "pt",
      puppet: "pierrot",
      joined_at: "2026-12-04T12:00:00.000Z",
    };
    const p2: ParticipantSession = {
      id: "p2",
      room_id: "r1",
      display_name: "Bruno",
      language: "pt",
      puppet: "corvo",
      joined_at: "2026-12-04T12:01:00.000Z",
    };

    const blocks: TowerBlock[] = Array.from({ length: 60 }, (_, idx) => ({
      id: `b-${idx + 1}`,
      room_id: "r1",
      message_id: `m-${idx + 1}`,
      language: "pt",
      participant_id: idx < 35 ? "p1" : "p2",
      position: idx + 1,
      created_at: `2026-12-04T12:02:${String(idx).padStart(2, "0")}.000Z`,
    }));

    expect(computeWinner([p1, p2], blocks.slice(0, 59))).toBeNull();

    const scores = computeParticipantScores([p1, p2], blocks);
    expect(scores.map((s) => [s.participant.id, s.score])).toEqual([
      ["p1", 35],
      ["p2", 25],
    ]);

    const winner = computeWinner([p1, p2], blocks);
    expect(winner).not.toBeNull();
    expect(winner?.participant.id).toBe("p1");
    expect(winner?.score).toBe(35);
    expect(winner?.isTie).toBe(false);
  });
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
});