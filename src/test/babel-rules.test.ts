import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_CODES,
  MAX_TOWER_BLOCKS,
  PUPPET_IDS,
  PUPPET_MAP,
  STAGE_CHALLENGES,
  TOWER_SLOTS,
  clearSavedParticipant,
  computeParticipantScores,
  computeWinner,
  evaluateChallengeMatch,
  evaluateMessageForBlock,
  getChallengeForIndex,
  getCrossLanguageTargets,
  getTurnStatus,
  isBonusChallengeRound,
  isPuppetId,
  loadSavedParticipant,
  saveParticipant,
  shouldAddTowerBlock,
  shouldResetRoomOnJoin,
  shouldResetRoomOnLeave,
  shouldTranslateForViewer,
  validateDisplayName,
  validateMessageText,
  type ParticipantSession,
  type TowerBlock,
} from "@/lib/babel";

describe("Torre de Babel domain rules", () => {
  it("supports Portuguese as default language and 4 distinct colored puppets", () => {
    expect(DEFAULT_LANGUAGE).toBe("pt");
    expect(LANGUAGE_CODES).toContain("pt");
    expect(PUPPET_IDS).toEqual([
      "pierrot",
      "corvo",
      "dama",
      "relojoeiro",
    ]);
    expect(isPuppetId("frankenstein")).toBe(false);
    const uniqueColors = new Set(PUPPET_IDS.map((id) => PUPPET_MAP[id].cssVar));
    expect(uniqueColors.size).toBe(4);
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

  it("adds a tower block for any language and enforces the 10-block cap", () => {
    expect(MAX_TOWER_BLOCKS).toBe(10);
    expect(getCrossLanguageTargets("pt", ["pt", "pt"])).toEqual([]);
    expect(shouldAddTowerBlock("pt", [], 0)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "pt"], 0)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "en", "ja"], 0)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "en"], MAX_TOWER_BLOCKS - 1)).toBe(true);
    expect(shouldAddTowerBlock("pt", ["pt", "en"], MAX_TOWER_BLOCKS)).toBe(false);
  });

  it("defines 10 unique architectural pyramid tower block positions", () => {
    expect(TOWER_SLOTS).toHaveLength(10);
    expect(TOWER_SLOTS[0]?.position).toBe(1);
    expect(TOWER_SLOTS[9]?.position).toBe(10);
  });

  it("resets the room only when the last remaining participant leaves", () => {
    expect(shouldResetRoomOnLeave("p1", [])).toBe(true);
    expect(shouldResetRoomOnLeave("p1", ["p1"])).toBe(true);
    expect(shouldResetRoomOnLeave("p1", ["p1", "p2"])).toBe(false);
    expect(shouldResetRoomOnLeave("p1", ["p2"])).toBe(false);
  });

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

  it("computes per-participant scores and determines the winner at 10 blocks", () => {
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

    const blocks: TowerBlock[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `b-${idx + 1}`,
      room_id: "r1",
      message_id: `m-${idx + 1}`,
      language: "pt",
      participant_id: idx < 6 ? "p1" : "p2",
      position: idx + 1,
      created_at: `2026-12-04T12:02:${String(idx).padStart(2, "0")}.000Z`,
    }));

    expect(computeWinner([p1, p2], blocks.slice(0, 9))).toBeNull();

    const scores = computeParticipantScores([p1, p2], blocks);
    expect(scores.map((s) => [s.participant.id, s.score])).toEqual([
      ["p1", 6],
      ["p2", 4],
    ]);

    const winner = computeWinner([p1, p2], blocks);
    expect(winner).not.toBeNull();
    expect(winner?.participant.id).toBe("p1");
    expect(winner?.score).toBe(6);
    expect(winner?.isTie).toBe(false);
  });

  it("enforces phrase quality, turn alternation, and stage challenge rules", () => {
    const keywordChallenge = STAGE_CHALLENGES.find((c) => c.id === "kw-segredo")!;
    const questionChallenge = STAGE_CHALLENGES.find((c) => c.id === "ms-pergunta")!;

    expect(evaluateChallengeMatch("Tenho um segredo antigo", keywordChallenge)).toBe(true);
    expect(evaluateChallengeMatch("Hoje faz sol no palco", keywordChallenge)).toBe(false);
    expect(evaluateChallengeMatch("Quem subiu ao palco?", questionChallenge)).toBe(true);
    expect(isBonusChallengeRound(0)).toBe(false);
    expect(isBonusChallengeRound(2)).toBe(true);

    // Reject single-letter spam
    expect(
      evaluateMessageForBlock({
        text: "g",
        participantId: "p1",
        onlineParticipantCount: 1,
        challenge: keywordChallenge,
        currentBlockCount: 0,
      }).eligible,
    ).toBe(false);

    // Reject repeated characters
    expect(
      evaluateMessageForBlock({
        text: "aaaaaaaa aaaaaaaa",
        participantId: "p1",
        onlineParticipantCount: 1,
        challenge: keywordChallenge,
        currentBlockCount: 0,
      }).eligible,
    ).toBe(false);

    // Reject duplicate of previous message
    expect(
      evaluateMessageForBlock({
        text: "Guardo um segredo aqui",
        participantId: "p1",
        previousOwnMessage: "Guardo um segredo aqui",
        onlineParticipantCount: 1,
        challenge: keywordChallenge,
        currentBlockCount: 0,
      }).eligible,
    ).toBe(false);

    // Reject consecutive scoring by same player when 2+ players are online
    expect(
      evaluateMessageForBlock({
        text: "Guardo um segredo aqui",
        participantId: "p1",
        onlineParticipantCount: 2,
        lastBlockParticipantId: "p1",
        challenge: keywordChallenge,
        currentBlockCount: 1,
      }).eligible,
    ).toBe(false);

    // Accept valid phrase meeting challenge when turn is free
    expect(
      evaluateMessageForBlock({
        text: "Guardo um segredo aqui",
        participantId: "p2",
        onlineParticipantCount: 2,
        lastBlockParticipantId: "p1",
        challenge: keywordChallenge,
        currentBlockCount: 1,
      }).eligible,
    ).toBe(true);
  });

  it("uses the same challenge for a given round index on every device", () => {
    expect(getChallengeForIndex(0)).toEqual(STAGE_CHALLENGES[0]);
    expect(getChallengeForIndex(1)).toEqual(STAGE_CHALLENGES[1]);
    expect(getChallengeForIndex(STAGE_CHALLENGES.length)).toEqual(STAGE_CHALLENGES[0]);
    expect(getChallengeForIndex(-1)).toEqual(STAGE_CHALLENGES[0]);
  });

  it("reports clear turn status across solo, free start, waiting, and active turns", () => {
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

    expect(getTurnStatus([p1], "p1", null).mode).toBe("solo");
    expect(getTurnStatus([p1, p2], "p1", null).mode).toBe("free");

    const waiting = getTurnStatus([p1, p2], "p1", "p1");
    expect(waiting.mode).toBe("waiting");
    expect(waiting.isYourTurn).toBe(false);
    expect(waiting.label).toContain("Bruno");

    const yourTurn = getTurnStatus([p1, p2], "p2", "p1");
    expect(yourTurn.mode).toBe("your_turn");
    expect(yourTurn.isYourTurn).toBe(true);
    expect(yourTurn.label).toContain("Sua vez");
  });
});
