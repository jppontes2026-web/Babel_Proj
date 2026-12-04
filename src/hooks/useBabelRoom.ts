import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { resetRoomFn } from "@/lib/room.functions";
import { translateMessageFn } from "@/lib/translate.functions";
import {
  evaluateMessageForBlock,
  getChallengeForIndex,
  getCrossLanguageTargets,
  isBonusChallengeRound,
  isLanguageCode,
  isPuppetId,
  MAX_MESSAGES_HISTORY,
  MAX_TOWER_BLOCKS,
  pickRandomGesture,
  shouldResetRoomOnLeave,
  shouldTranslateForViewer,
  STAGE_CHALLENGES,
  validateMessageText,
  type BabelMessage,
  type LanguageCode,
  type ParticipantSession,
  type PuppetGesture,
  type PuppetId,
  type StageChallenge,
  type TowerBlock,
} from "@/lib/babel";

export interface MessageBlockMeta {
  status: "chat_only" | "pending_applause" | "awarded" | "booed";
  reason?: string | null;
  applaudedBy: string[];
  blocksAwarded: number;
  challengeIndex: number;
  isBonus: boolean;
}

export interface ActiveSpeech {
  messageId: string;
  participantId: string;
  senderName: string;
  sourceLanguage: LanguageCode;
  puppet?: PuppetId;
  originalText: string;
  gesture: PuppetGesture;
}

type TranslationMap = Record<string, Partial<Record<LanguageCode, string>>>;

export function useBabelRoom(participant: ParticipantSession) {
  const [messages, setMessages] = useState<BabelMessage[]>([]);
  const [translations, setTranslations] = useState<TranslationMap>({});
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const [towerBlocks, setTowerBlocks] = useState<TowerBlock[]>([]);
  const [latestBlockId, setLatestBlockId] = useState<string | null>(null);
  const [onlineParticipants, setOnlineParticipants] = useState<ParticipantSession[]>([
    participant,
  ]);
  const [activeSpeech, setActiveSpeech] = useState<ActiveSpeech | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const [currentChallenge, setCurrentChallenge] = useState<StageChallenge>(
    STAGE_CHALLENGES[0]!,
  );
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [lastBlockParticipantId, setLastBlockParticipantId] = useState<string | null>(null);
  const [messageMeta, setMessageMeta] = useState<Record<string, MessageBlockMeta>>({});

  const [chatSince, setChatSince] = useState(participant.joined_at);
  const [towerSince, setTowerSince] = useState(
    participant.tower_since ?? participant.joined_at,
  );
  const freshTowerRef = useRef<boolean>(Boolean(participant.fresh_tower));
  freshTowerRef.current = Boolean(participant.fresh_tower) || freshTowerRef.current;

  const challengeRef = useRef<StageChallenge>(currentChallenge);
  challengeRef.current = currentChallenge;
  const challengeIndexRef = useRef<number>(challengeIndex);
  challengeIndexRef.current = challengeIndex;
  const lastBlockParticipantRef = useRef<string | null>(lastBlockParticipantId);
  lastBlockParticipantRef.current = lastBlockParticipantId;
  const messagesRef = useRef<BabelMessage[]>(messages);
  messagesRef.current = messages;
  const messageMetaRef = useRef<Record<string, MessageBlockMeta>>(messageMeta);
  messageMetaRef.current = messageMeta;

  const runTranslate = useServerFn(translateMessageFn);
  const runTranslateRef = useRef(runTranslate);
  runTranslateRef.current = runTranslate;
  const runResetRoom = useServerFn(resetRoomFn);
  const presenceChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const dbChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const participantsCacheRef = useRef<Map<string, ParticipantSession>>(
    new Map([[participant.id, participant]]),
  );
  const onlineRef = useRef<ParticipantSession[]>([participant]);
  onlineRef.current = onlineParticipants;

  const towerCountRef = useRef<number>(0);
  towerCountRef.current = towerBlocks.length;
  const towerBlocksRef = useRef<TowerBlock[]>(towerBlocks);
  towerBlocksRef.current = towerBlocks;
  const towerSinceRef = useRef<string>(towerSince);
  towerSinceRef.current = towerSince;

  const messagePuppetRef = useRef<Map<string, PuppetId>>(new Map());
  const messageParticipantRef = useRef<Map<string, string>>(new Map());
  const requestedTranslationsRef = useRef<Set<string>>(new Set());
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerSpeech = useCallback((speech: ActiveSpeech) => {
    setActiveSpeech(speech);
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    speechTimerRef.current = setTimeout(() => {
      setActiveSpeech((current) =>
        current?.messageId === speech.messageId ? null : current,
      );
    }, 5600);
  }, []);

  const appendAwardedBlocks = useCallback(
    (
      messageId: string,
      authorId: string,
      language: LanguageCode,
      puppet: PuppetId | undefined,
      createdAt: string,
      count: number,
      tag: string,
    ) => {
      if (count <= 0) return;
      let lastAddedId: string | null = null;
      setTowerBlocks((prev) => {
        if (prev.length >= MAX_TOWER_BLOCKS) return prev;
        const available = MAX_TOWER_BLOCKS - prev.length;
        const toAdd = Math.min(count, available);
        if (toAdd <= 0) return prev;

        const next = [...prev];
        for (let i = 1; i <= toAdd; i++) {
          const blockId = `award-${messageId}-${tag}-${i}`;
          const alreadyHasMainBlock =
            tag === "main" &&
            i === 1 &&
            next.some((b) => b.message_id === messageId);
          if (alreadyHasMainBlock || next.some((b) => b.id === blockId)) continue;
          const block: TowerBlock = {
            id: blockId,
            room_id: participant.room_id,
            message_id: messageId,
            language,
            ...(puppet ? { puppet } : {}),
            participant_id: authorId,
            position: next.length + 1,
            created_at: createdAt,
          };
          next.push(block);
          lastAddedId = block.id;
        }
        return next.slice(0, MAX_TOWER_BLOCKS);
      });
      if (lastAddedId) {
        setLatestBlockId(lastAddedId);
      }
    },
    [participant.room_id],
  );

  const requestTranslations = useCallback(
    async (messageId: string, targetLanguages: LanguageCode[], trackForViewer: boolean) => {
      const targets = targetLanguages.filter((lang) => {
        const key = `${messageId}:${lang}`;
        if (requestedTranslationsRef.current.has(key)) return false;
        requestedTranslationsRef.current.add(key);
        return true;
      });
      if (targets.length === 0) return;

      if (trackForViewer) {
        setPendingIds((prev) => new Set(prev).add(messageId));
        setFailedIds((prev) => {
          if (!prev.has(messageId)) return prev;
          const next = new Set(prev);
          next.delete(messageId);
          return next;
        });
      }

      try {
        const result = await runTranslateRef.current({
          data: { messageId, targetLanguages: targets },
        });

        if (result?.translations && Object.keys(result.translations).length > 0) {
          setTranslations((prev) => ({
            ...prev,
            [messageId]: {
              ...(prev[messageId] ?? {}),
              ...result.translations,
            },
          }));
        }

        if (trackForViewer && result?.failedLanguages?.includes(participant.language)) {
          setFailedIds((prev) => new Set(prev).add(messageId));
        }
      } catch {
        if (trackForViewer) {
          setFailedIds((prev) => new Set(prev).add(messageId));
        }
      } finally {
        if (trackForViewer) {
          setPendingIds((prev) => {
            if (!prev.has(messageId)) return prev;
            const next = new Set(prev);
            next.delete(messageId);
            return next;
          });
        }
      }
    },
    [participant.language],
  );

  // Load last 50 messages, cached translations, and tower blocks
  useEffect(() => {
    let cancelled = false;

    async function hydrateRoom() {
      setLoadingRoom(true);
      try {
        const useFreshTower = freshTowerRef.current;

        const [messagesRes, blocksRes] = await Promise.all([
          supabase
            .from("messages")
            .select(
              "id, room_id, participant_id, original_text, source_language, gesture, created_at, participants(id, room_id, display_name, language, puppet, joined_at)",
            )
            .eq("room_id", participant.room_id)
            .gte("created_at", chatSince)
            .order("created_at", { ascending: false })
            .limit(MAX_MESSAGES_HISTORY),
          useFreshTower
            ? Promise.resolve({ data: null })
            : supabase
                .from("tower_blocks")
                .select("id, room_id, message_id, language, position, created_at")
                .eq("room_id", participant.room_id)
                .gte("created_at", towerSince)
                .order("position", { ascending: true })
                .limit(MAX_TOWER_BLOCKS),
        ]);

        if (cancelled) return;

        const rawMessages = (messagesRes.data ?? []).slice().reverse();
        const formattedMessages: BabelMessage[] = rawMessages
          .filter((row) => isLanguageCode(row.source_language))
          .map((row) => {
            const p = row.participants as unknown as {
              id: string;
              room_id: string;
              display_name: string;
              language: string;
              puppet: string;
              joined_at: string;
            } | null;

            if (p && isLanguageCode(p.language) && isPuppetId(p.puppet)) {
              participantsCacheRef.current.set(p.id, {
                id: p.id,
                room_id: p.room_id,
                display_name: p.display_name,
                language: p.language,
                puppet: p.puppet,
                joined_at: p.joined_at,
              });
            }

            const gesture: PuppetGesture =
              row.gesture === "tilt" || row.gesture === "jump" ? row.gesture : "wave";

            return {
              id: row.id,
              room_id: row.room_id,
              participant_id: row.participant_id,
              original_text: row.original_text,
              source_language: row.source_language as LanguageCode,
              gesture,
              created_at: row.created_at,
              ...(p && isLanguageCode(p.language) && isPuppetId(p.puppet)
                ? {
                    sender: {
                      display_name: p.display_name,
                      language: p.language,
                      puppet: p.puppet,
                    },
                  }
                : {}),
            };
          });

        setMessages(formattedMessages);

        for (const msg of formattedMessages) {
          messageParticipantRef.current.set(msg.id, msg.participant_id);
          if (msg.sender?.puppet) {
            messagePuppetRef.current.set(msg.id, msg.sender.puppet);
          }
        }

        if (!useFreshTower) {
          const missingBlockMsgIds = Array.from(
            new Set(
              (blocksRes.data ?? [])
                .map((b) => b.message_id)
                .filter(
                  (id) =>
                    !messagePuppetRef.current.has(id) ||
                    !messageParticipantRef.current.has(id),
                ),
            ),
          );

          if (missingBlockMsgIds.length > 0) {
            const { data: blockMsgRows } = await supabase
              .from("messages")
              .select("id, participant_id, participants(puppet)")
              .in("id", missingBlockMsgIds);

            if (!cancelled && blockMsgRows) {
              for (const row of blockMsgRows) {
                messageParticipantRef.current.set(row.id, row.participant_id);
                const p = row.participants as unknown as { puppet: string } | null;
                if (p && isPuppetId(p.puppet)) {
                  messagePuppetRef.current.set(row.id, p.puppet);
                }
              }
            }
          }

          const formattedBlocks: TowerBlock[] = (blocksRes.data ?? [])
            .filter((b) => isLanguageCode(b.language))
            .map((b) => {
              const blockPuppet = messagePuppetRef.current.get(b.message_id);
              const blockParticipantId = messageParticipantRef.current.get(b.message_id);
              return {
                id: b.id,
                room_id: b.room_id,
                message_id: b.message_id,
                language: b.language as LanguageCode,
                ...(blockPuppet ? { puppet: blockPuppet } : {}),
                ...(blockParticipantId ? { participant_id: blockParticipantId } : {}),
                position: b.position,
                created_at: b.created_at,
              };
            });
          setTowerBlocks((prev) => (prev.length > formattedBlocks.length ? prev : formattedBlocks));
        }

        const msgIds = formattedMessages.map((m) => m.id);
        const initialMap: TranslationMap = {};
        if (msgIds.length > 0) {
          const { data: transRows } = await supabase
            .from("translations")
            .select("message_id, target_language, translated_text")
            .in("message_id", msgIds);

          if (!cancelled && transRows) {
            for (const row of transRows) {
              if (!isLanguageCode(row.target_language)) continue;
              const entry = (initialMap[row.message_id] ??= {});
              entry[row.target_language] = row.translated_text;
            }
            setTranslations(initialMap);
          }
        }

        // Trigger translations for recent history messages missing the viewer's language
        if (!cancelled) {
          const missingViewer = formattedMessages
            .filter(
              (m) =>
                shouldTranslateForViewer(m.source_language, participant.language) &&
                !initialMap[m.id]?.[participant.language],
            )
            .slice(-10);
          for (const m of missingViewer) {
            void requestTranslations(m.id, [participant.language], true);
          }
        }
      } finally {
        if (!cancelled) setLoadingRoom(false);
      }
    }

    void hydrateRoom();
    return () => {
      cancelled = true;
    };
  }, [
    participant.room_id,
    participant.language,
    chatSince,
    towerSince,
    requestTranslations,
  ]);

  // Realtime Presence + Database subscriptions
  useEffect(() => {
    const presenceChannel = supabase.channel(
      `torre-de-babel-presence-${participant.room_id}`,
      {
        config: { presence: { key: participant.id } },
      },
    );
    presenceChannelRef.current = presenceChannel;

    const syncPresence = () => {
      const state = presenceChannel.presenceState<ParticipantSession>();
      const list: ParticipantSession[] = [];
      const seen = new Set<string>();

      for (const entries of Object.values(state)) {
        const first = entries[0];
        if (
          first &&
          typeof first.id === "string" &&
          !seen.has(first.id) &&
          isLanguageCode(first.language) &&
          isPuppetId(first.puppet)
        ) {
          seen.add(first.id);
          const item: ParticipantSession = {
            id: first.id,
            room_id: first.room_id,
            display_name: first.display_name,
            language: first.language,
            puppet: first.puppet,
            joined_at: first.joined_at,
          };
          participantsCacheRef.current.set(item.id, item);
          list.push(item);
        }
      }

      if (!seen.has(participant.id)) {
        list.unshift(participant);
      }

      list.sort((a, b) => a.joined_at.localeCompare(b.joined_at));
      setOnlineParticipants(list);

      if (list.length > 1 && list[0]?.id === participant.id) {
        void dbChannelRef.current?.send({
          type: "broadcast",
          event: "challenge_sync",
          payload: {
            challengeId: challengeRef.current.id,
            challengeIndex: challengeIndexRef.current,
            lastBlockParticipantId: lastBlockParticipantRef.current,
            blocks: towerBlocksRef.current,
            towerSince: towerSinceRef.current,
          },
        });
      }
    };

    presenceChannel
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track(participant);
        }
      });

    const dbChannel = supabase
      .channel(`torre-de-babel-db-${participant.room_id}`)
      .on(
        "broadcast",
        { event: "round_reset" },
        (message) => {
          const data = message["payload"] as
            | { resetAt?: unknown; freshTower?: unknown }
            | undefined;
          const resetAt =
            typeof data?.resetAt === "string"
              ? data.resetAt
              : new Date().toISOString();
          const fresh = Boolean(data?.freshTower);
          if (fresh) {
            freshTowerRef.current = true;
          }
          setChatSince(resetAt);
          setTowerSince(resetAt);
          setMessages([]);
          setTranslations({});
          setPendingIds(new Set());
          setFailedIds(new Set());
          setTowerBlocks([]);
          setLatestBlockId(null);
          setActiveSpeech(null);
          setMessageMeta({});
          lastBlockParticipantRef.current = null;
          setLastBlockParticipantId(null);
          challengeIndexRef.current = 0;
          challengeRef.current = STAGE_CHALLENGES[0]!;
          setChallengeIndex(0);
          setCurrentChallenge(STAGE_CHALLENGES[0]!);
          messagePuppetRef.current.clear();
          messageParticipantRef.current.clear();
          requestedTranslationsRef.current.clear();
        },
      )
      .on(
        "broadcast",
        { event: "request_challenge_sync" },
        () => {
          if (
            onlineRef.current[0]?.id === participant.id ||
            challengeIndexRef.current > 0 ||
            lastBlockParticipantRef.current !== null ||
            towerBlocksRef.current.length > 0
          ) {
            void dbChannelRef.current?.send({
              type: "broadcast",
              event: "challenge_sync",
              payload: {
                challengeId: challengeRef.current.id,
                challengeIndex: challengeIndexRef.current,
                lastBlockParticipantId: lastBlockParticipantRef.current,
                blocks: towerBlocksRef.current,
                towerSince: towerSinceRef.current,
              },
            });
          }
        },
      )
      .on(
        "broadcast",
        { event: "challenge_sync" },
        (message) => {
          const data = message["payload"] as
            | {
                challengeId?: unknown;
                challengeIndex?: unknown;
                lastBlockParticipantId?: unknown;
                blocks?: unknown;
                towerSince?: unknown;
              }
            | undefined;
          if (typeof data?.challengeIndex !== "number") return;
          const isNewerIndex = data.challengeIndex > challengeIndexRef.current;
          const isSameIndexWithTurnUpdate =
            data.challengeIndex === challengeIndexRef.current &&
            lastBlockParticipantRef.current === null &&
            typeof data.lastBlockParticipantId === "string";

          if (data.challengeIndex >= challengeIndexRef.current) {
            const syncedChallenge = getChallengeForIndex(data.challengeIndex);
            challengeRef.current = syncedChallenge;
            challengeIndexRef.current = data.challengeIndex;
            if (isNewerIndex) setChallengeIndex(data.challengeIndex);
            setCurrentChallenge(syncedChallenge);
          }
          if (isNewerIndex || isSameIndexWithTurnUpdate) {
            if (
              typeof data.lastBlockParticipantId === "string" ||
              data.lastBlockParticipantId === null
            ) {
              setLastBlockParticipantId(data.lastBlockParticipantId);
            }
          }

          if (
            Array.isArray(data.blocks) &&
            data.blocks.length > towerBlocksRef.current.length
          ) {
            const syncedBlocks = (data.blocks as TowerBlock[]).slice(0, MAX_TOWER_BLOCKS);
            setTowerBlocks(syncedBlocks);
          }
          if (typeof data.towerSince === "string" && data.towerSince < towerSinceRef.current) {
            setTowerSince(data.towerSince);
          }
        },
      )
      .on(
        "broadcast",
        { event: "message_meta" },
        (message) => {
          const data = message["payload"] as
            | {
                messageId?: unknown;
                status?: unknown;
                reason?: unknown;
                challengeIndex?: unknown;
                isBonus?: unknown;
              }
            | undefined;
          if (typeof data?.messageId !== "string") return;
          const status =
            data.status === "chat_only" ||
            data.status === "pending_applause" ||
            data.status === "awarded" ||
            data.status === "booed"
              ? data.status
              : "chat_only";
          const msgId = data.messageId;
          setMessageMeta((prev) => ({
            ...prev,
            ...(prev[msgId]?.status === "awarded" || prev[msgId]?.status === "booed"
              ? {}
              : {
                  [msgId]: {
                    status,
                    reason: typeof data.reason === "string" ? data.reason : null,
                    applaudedBy: prev[msgId]?.applaudedBy ?? [],
                    blocksAwarded: prev[msgId]?.blocksAwarded ?? 0,
                    challengeIndex:
                      typeof data.challengeIndex === "number"
                        ? data.challengeIndex
                        : challengeIndexRef.current,
                    isBonus: Boolean(data.isBonus),
                  },
                }),
          }));
        },
      )
      .on(
        "broadcast",
        { event: "message_applause" },
        (message) => {
          const data = message["payload"] as
            | {
                messageId?: unknown;
                authorId?: unknown;
                authorLang?: unknown;
                authorPuppet?: unknown;
                createdAt?: unknown;
                byParticipantId?: unknown;
                blocksToAdd?: unknown;
                isFirstApproval?: unknown;
                nextChallengeId?: unknown;
                nextChallengeIndex?: unknown;
              }
            | undefined;
          if (
            typeof data?.messageId !== "string" ||
            typeof data.byParticipantId !== "string" ||
            typeof data.authorId !== "string" ||
            typeof data.authorLang !== "string" ||
            !isLanguageCode(data.authorLang)
          ) {
            return;
          }

          const msgId = data.messageId;
          const byId = data.byParticipantId;
          const blocksToAdd = typeof data.blocksToAdd === "number" ? data.blocksToAdd : 1;
          const isFirstApproval = Boolean(data.isFirstApproval);
          const authorPuppet =
            typeof data.authorPuppet === "string" && isPuppetId(data.authorPuppet)
              ? data.authorPuppet
              : messagePuppetRef.current.get(msgId);
          const createdAt =
            typeof data.createdAt === "string" ? data.createdAt : new Date().toISOString();

          const existingMeta = messageMetaRef.current[msgId];
          if (
            existingMeta?.status === "booed" ||
            existingMeta?.applaudedBy.includes(byId)
          ) {
            return;
          }

          appendAwardedBlocks(
            msgId,
            data.authorId,
            data.authorLang,
            authorPuppet,
            createdAt,
            blocksToAdd,
            isFirstApproval ? "main" : `ov-${byId}`,
          );

          setMessageMeta((prev) => {
            const cur = prev[msgId];
            const prevApplauded = cur?.applaudedBy ?? [];
            if (prevApplauded.includes(byId)) return prev;
            return {
              ...prev,
              [msgId]: {
                status: "awarded",
                reason: null,
                applaudedBy: [...prevApplauded, byId],
                blocksAwarded: (cur?.blocksAwarded ?? 0) + blocksToAdd,
                challengeIndex: cur?.challengeIndex ?? challengeIndexRef.current,
                isBonus: cur?.isBonus ?? false,
              },
            };
          });

          if (isFirstApproval) {
            setLastBlockParticipantId(data.authorId);
            if (
              typeof data.nextChallengeIndex === "number" &&
              data.nextChallengeIndex > challengeIndexRef.current
            ) {
              const nextChallenge = getChallengeForIndex(data.nextChallengeIndex);
              challengeRef.current = nextChallenge;
              challengeIndexRef.current = data.nextChallengeIndex;
              setChallengeIndex(data.nextChallengeIndex);
              setCurrentChallenge(nextChallenge);
            }
          }
        },
      )
      .on(
        "broadcast",
        { event: "message_boo" },
        (message) => {
          const data = message["payload"] as
            | {
                messageId?: unknown;
                nextChallengeIndex?: unknown;
                lastBlockParticipantId?: unknown;
              }
            | undefined;
          if (
            typeof data?.messageId !== "string" ||
            typeof data.nextChallengeIndex !== "number" ||
            typeof data.lastBlockParticipantId !== "string"
          ) {
            return;
          }

          const messageId = data.messageId;
          const existingMeta = messageMetaRef.current[messageId];
          if (existingMeta?.status === "awarded" || existingMeta?.status === "booed") {
            return;
          }

          lastBlockParticipantRef.current = data.lastBlockParticipantId;
          setLastBlockParticipantId(data.lastBlockParticipantId);
          setMessageMeta((prev) => {
            const current = prev[messageId];
            if (current?.status === "awarded" || current?.status === "booed") return prev;
            return {
              ...prev,
              [messageId]: {
                status: "booed",
                reason: null,
                applaudedBy: current?.applaudedBy ?? [],
                blocksAwarded: 0,
                challengeIndex: current?.challengeIndex ?? challengeIndexRef.current,
                isBonus: current?.isBonus ?? false,
              },
            };
          });

          if (data.nextChallengeIndex > challengeIndexRef.current) {
            const nextChallenge = getChallengeForIndex(data.nextChallengeIndex);
            challengeRef.current = nextChallenge;
            challengeIndexRef.current = data.nextChallengeIndex;
            setChallengeIndex(data.nextChallengeIndex);
            setCurrentChallenge(nextChallenge);
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `room_id=eq.${participant.room_id}`,
        },
        async (payload) => {
          const row = payload.new as {
            id: string;
            room_id: string;
            participant_id: string;
            original_text: string;
            source_language: string;
            gesture: string;
            created_at: string;
          };
          if (!isLanguageCode(row.source_language)) return;

          let senderInfo = participantsCacheRef.current.get(row.participant_id);
          if (!senderInfo) {
            const { data: fetched } = await supabase
              .from("participants")
              .select("id, room_id, display_name, language, puppet, joined_at")
              .eq("id", row.participant_id)
              .maybeSingle();
            if (fetched && isLanguageCode(fetched.language) && isPuppetId(fetched.puppet)) {
              senderInfo = {
                id: fetched.id,
                room_id: fetched.room_id,
                display_name: fetched.display_name,
                language: fetched.language,
                puppet: fetched.puppet,
                joined_at: fetched.joined_at,
              };
              participantsCacheRef.current.set(senderInfo.id, senderInfo);
            }
          }

          const gesture: PuppetGesture =
            row.gesture === "tilt" || row.gesture === "jump" ? row.gesture : "wave";

          const incoming: BabelMessage = {
            id: row.id,
            room_id: row.room_id,
            participant_id: row.participant_id,
            original_text: row.original_text,
            source_language: row.source_language,
            gesture,
            created_at: row.created_at,
            ...(senderInfo
              ? {
                  sender: {
                    display_name: senderInfo.display_name,
                    language: senderInfo.language,
                    puppet: senderInfo.puppet,
                  },
                }
              : {}),
          };

          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming].slice(-MAX_MESSAGES_HISTORY);
          });

          messageParticipantRef.current.set(incoming.id, incoming.participant_id);
          if (incoming.sender?.puppet) {
            messagePuppetRef.current.set(incoming.id, incoming.sender.puppet);
          }

          if (incoming.participant_id !== participant.id) {
            setMessageMeta((prev) => {
              if (prev[incoming.id]) return prev;
              const prevOwn = [...messagesRef.current]
                .reverse()
                .find((m) => m.participant_id === incoming.participant_id)?.original_text;
              const check = evaluateMessageForBlock({
                text: incoming.original_text,
                participantId: incoming.participant_id,
                previousOwnMessage: prevOwn,
                onlineParticipantCount: onlineRef.current.length,
                lastBlockParticipantId: lastBlockParticipantRef.current,
                challenge: challengeRef.current,
                currentBlockCount: towerCountRef.current,
              });
              const isBonus = isBonusChallengeRound(challengeIndexRef.current);
              return {
                ...prev,
                [incoming.id]: {
                  status: check.eligible ? "pending_applause" : "chat_only",
                  reason: check.reason,
                  applaudedBy: [],
                  blocksAwarded: 0,
                  challengeIndex: challengeIndexRef.current,
                  isBonus: check.eligible && isBonus,
                },
              };
            });
          }

          if (!freshTowerRef.current) {
            setTowerBlocks((prev) =>
              prev.map((b) =>
                b.message_id === incoming.id
                  ? {
                      ...b,
                      ...(incoming.sender?.puppet ? { puppet: incoming.sender.puppet } : {}),
                      participant_id: incoming.participant_id,
                    }
                  : b,
              ),
            );
          }

          triggerSpeech({
            messageId: incoming.id,
            participantId: incoming.participant_id,
            senderName: incoming.sender?.display_name ?? "Visitante",
            sourceLanguage: incoming.source_language,
            ...(incoming.sender?.puppet ? { puppet: incoming.sender.puppet } : {}),
            originalText: incoming.original_text,
            gesture: incoming.gesture,
          });

          if (shouldTranslateForViewer(incoming.source_language, participant.language)) {
            void requestTranslations(incoming.id, [participant.language], true);
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "translations",
        },
        (payload) => {
          const row = payload.new as {
            message_id: string;
            target_language: string;
            translated_text: string;
          };
          if (!isLanguageCode(row.target_language)) return;
          setTranslations((prev) => ({
            ...prev,
            [row.message_id]: {
              ...(prev[row.message_id] ?? {}),
              [row.target_language]: row.translated_text,
            },
          }));
          if (row.target_language === participant.language) {
            setPendingIds((prev) => {
              if (!prev.has(row.message_id)) return prev;
              const next = new Set(prev);
              next.delete(row.message_id);
              return next;
            });
            setFailedIds((prev) => {
              if (!prev.has(row.message_id)) return prev;
              const next = new Set(prev);
              next.delete(row.message_id);
              return next;
            });
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "tower_blocks",
          filter: `room_id=eq.${participant.room_id}`,
        },
        async (payload) => {
          const row = payload.new as {
            id: string;
            room_id: string;
            message_id: string;
            language: string;
            position: number;
            created_at: string;
          };
          if (!isLanguageCode(row.language) || freshTowerRef.current) return;
          let blockPuppet = messagePuppetRef.current.get(row.message_id);
          let blockParticipantId = messageParticipantRef.current.get(row.message_id);

          if (!blockPuppet || !blockParticipantId) {
            const { data: msgMeta } = await supabase
              .from("messages")
              .select("participant_id, participants(puppet)")
              .eq("id", row.message_id)
              .maybeSingle();
            if (msgMeta) {
              blockParticipantId = msgMeta.participant_id;
              messageParticipantRef.current.set(row.message_id, msgMeta.participant_id);
              const p = msgMeta.participants as unknown as { puppet: string } | null;
              if (p && isPuppetId(p.puppet)) {
                blockPuppet = p.puppet;
                messagePuppetRef.current.set(row.message_id, p.puppet);
              }
            }
          }

          const block: TowerBlock = {
            id: row.id,
            room_id: row.room_id,
            message_id: row.message_id,
            language: row.language,
            ...(blockPuppet ? { puppet: blockPuppet } : {}),
            ...(blockParticipantId ? { participant_id: blockParticipantId } : {}),
            position: row.position,
            created_at: row.created_at,
          };
          setTowerBlocks((prev) => {
            if (
              prev.length >= MAX_TOWER_BLOCKS ||
              prev.some(
                (b) =>
                  b.id === block.id ||
                  b.position === block.position ||
                  b.message_id === block.message_id,
              )
            ) {
              return prev;
            }
            return [...prev, block]
              .sort((a, b) => a.position - b.position)
              .slice(0, MAX_TOWER_BLOCKS);
          });
          setLatestBlockId(block.id);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "tower_blocks",
        },
        (payload) => {
          const oldId = (payload.old as { id?: string } | null)?.id;
          if (!oldId) return;
          setTowerBlocks((prev) => prev.filter((b) => b.id !== oldId));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const oldId = (payload.old as { id?: string } | null)?.id;
          if (!oldId) return;
          setMessages((prev) => prev.filter((m) => m.id !== oldId));
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void dbChannel.send({
            type: "broadcast",
            event: "request_challenge_sync",
            payload: { from: participant.id },
          });
        }
      });
    dbChannelRef.current = dbChannel;

    return () => {
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
      presenceChannelRef.current = null;
      dbChannelRef.current = null;
      void supabase.removeChannel(presenceChannel);
      void supabase.removeChannel(dbChannel);
    };
  }, [participant, requestTranslations, triggerSpeech, appendAwardedBlocks]);

  const sendMessage = useCallback(
    async (rawText: string): Promise<{ ok: boolean; error?: string }> => {
      const check = validateMessageText(rawText);
      if (!check.valid) {
        return { ok: false, error: check.error ?? "Mensagem inválida." };
      }

      setSending(true);
      try {
        const previousOwnMessage = [...messagesRef.current]
          .reverse()
          .find((m) => m.participant_id === participant.id)?.original_text;

        const eligibility = evaluateMessageForBlock({
          text: check.trimmed,
          participantId: participant.id,
          previousOwnMessage,
          onlineParticipantCount: onlineRef.current.length,
          lastBlockParticipantId: lastBlockParticipantRef.current,
          challenge: challengeRef.current,
          currentBlockCount: towerCountRef.current,
        });

        const gesture = pickRandomGesture();
        const { data: inserted, error: insertError } = await supabase
          .from("messages")
          .insert({
            room_id: participant.room_id,
            participant_id: participant.id,
            original_text: check.trimmed,
            source_language: participant.language,
            gesture,
          })
          .select("id, room_id, participant_id, original_text, source_language, gesture, created_at")
          .single();

        if (insertError || !inserted) {
          return { ok: false, error: "Não foi possível enviar a mensagem. Tente novamente." };
        }

        const createdMessage: BabelMessage = {
          id: inserted.id,
          room_id: inserted.room_id,
          participant_id: inserted.participant_id,
          original_text: inserted.original_text,
          source_language: participant.language,
          gesture,
          created_at: inserted.created_at,
          sender: {
            display_name: participant.display_name,
            language: participant.language,
            puppet: participant.puppet,
          },
        };

        setMessages((prev) => {
          if (prev.some((m) => m.id === createdMessage.id)) return prev;
          return [...prev, createdMessage].slice(-MAX_MESSAGES_HISTORY);
        });

        messagePuppetRef.current.set(inserted.id, participant.puppet);
        messageParticipantRef.current.set(inserted.id, participant.id);

        triggerSpeech({
          messageId: createdMessage.id,
          participantId: participant.id,
          senderName: participant.display_name,
          sourceLanguage: participant.language,
          puppet: participant.puppet,
          originalText: createdMessage.original_text,
          gesture,
        });

        const activeChallengeIdx = challengeIndexRef.current;
        const isBonus = eligibility.eligible && isBonusChallengeRound(activeChallengeIdx);
        const isSolo = onlineRef.current.length < 2;

        if (!eligibility.eligible) {
          setMessageMeta((prev) => ({
            ...prev,
            [inserted.id]: {
              status: "chat_only",
              reason: eligibility.reason,
              applaudedBy: [],
              blocksAwarded: 0,
              challengeIndex: activeChallengeIdx,
              isBonus: false,
            },
          }));
          void dbChannelRef.current?.send({
            type: "broadcast",
            event: "message_meta",
            payload: {
              messageId: inserted.id,
              status: "chat_only",
              reason: eligibility.reason,
              challengeIndex: activeChallengeIdx,
              isBonus: false,
            },
          });
        } else if (isSolo) {
          const blocksToAdd = Math.min(
            isBonus ? 2 : 1,
            Math.max(0, MAX_TOWER_BLOCKS - towerCountRef.current),
          );
          if (blocksToAdd > 0) {
            if (!freshTowerRef.current) {
              const { data: blockData } = await supabase
                .from("tower_blocks")
                .insert({
                  room_id: participant.room_id,
                  message_id: inserted.id,
                  language: participant.language,
                  position: 0,
                })
                .select("id")
                .maybeSingle();
              if (!blockData) {
                freshTowerRef.current = true;
              }
            }

            appendAwardedBlocks(
              inserted.id,
              participant.id,
              participant.language,
              participant.puppet,
              inserted.created_at,
              blocksToAdd,
              "main",
            );
            lastBlockParticipantRef.current = participant.id;
            setLastBlockParticipantId(participant.id);

            const nextIndex = activeChallengeIdx + 1;
            const nextChallenge = getChallengeForIndex(nextIndex);
            challengeRef.current = nextChallenge;
            challengeIndexRef.current = nextIndex;
            setCurrentChallenge(nextChallenge);
            setChallengeIndex(nextIndex);
            void dbChannelRef.current?.send({
              type: "broadcast",
              event: "challenge_sync",
              payload: {
                challengeId: nextChallenge.id,
                challengeIndex: nextIndex,
                lastBlockParticipantId: participant.id,
                blocks: towerBlocksRef.current,
                towerSince: towerSinceRef.current,
              },
            });
          }

          setMessageMeta((prev) => ({
            ...prev,
            [inserted.id]: {
              status: "awarded",
              reason: null,
              applaudedBy: [],
              blocksAwarded: blocksToAdd,
              challengeIndex: activeChallengeIdx,
              isBonus,
            },
          }));
        } else {
          setMessageMeta((prev) => ({
            ...prev,
            [inserted.id]: {
              status: "pending_applause",
              reason: null,
              applaudedBy: [],
              blocksAwarded: 0,
              challengeIndex: activeChallengeIdx,
              isBonus,
            },
          }));
          void dbChannelRef.current?.send({
            type: "broadcast",
            event: "message_meta",
            payload: {
              messageId: inserted.id,
              status: "pending_applause",
              reason: null,
              challengeIndex: activeChallengeIdx,
              isBonus,
            },
          });
        }

        const presentLangs = onlineRef.current.map((p) => p.language);
        const otherTargetLangs = getCrossLanguageTargets(participant.language, presentLangs);
        if (otherTargetLangs.length > 0) {
          void requestTranslations(inserted.id, otherTargetLangs, false);
        }

        return { ok: true };
      } catch {
        return { ok: false, error: "Erro de rede ao enviar a mensagem." };
      } finally {
        setSending(false);
      }
    },
    [participant, requestTranslations, triggerSpeech, appendAwardedBlocks],
  );

  const applaudMessage = useCallback(
    async (messageId: string) => {
      const msg = messagesRef.current.find((m) => m.id === messageId);
      if (!msg || msg.participant_id === participant.id) return;
      if (towerCountRef.current >= MAX_TOWER_BLOCKS) return;

      const curMeta = messageMetaRef.current[messageId];
      if (curMeta?.status === "chat_only") return;
      if (curMeta?.status === "booed") return;
      if (
        curMeta?.status === "pending_applause" &&
        curMeta.challengeIndex !== challengeIndexRef.current
      ) {
        return;
      }
      if (curMeta?.applaudedBy.includes(participant.id)) return;

      const isFirstApproval = !curMeta || curMeta.status === "pending_applause";
      const baseCount = isFirstApproval ? (curMeta?.isBonus ? 2 : 1) : 1;
      const blocksToAdd = Math.min(
        baseCount,
        Math.max(0, MAX_TOWER_BLOCKS - towerCountRef.current),
      );
      if (blocksToAdd <= 0) return;

      const nextChallenge = isFirstApproval
        ? getChallengeForIndex(challengeIndexRef.current + 1)
        : challengeRef.current;
      const nextChallengeIndex = isFirstApproval
        ? challengeIndexRef.current + 1
        : challengeIndexRef.current;

      if (isFirstApproval && !freshTowerRef.current) {
        const { data: blockData } = await supabase
          .from("tower_blocks")
          .insert({
            room_id: participant.room_id,
            message_id: msg.id,
            language: msg.source_language,
            position: 0,
          })
          .select("id")
          .maybeSingle();
        if (!blockData) {
          freshTowerRef.current = true;
        }
      }

      appendAwardedBlocks(
        msg.id,
        msg.participant_id,
        msg.source_language,
        msg.sender?.puppet,
        msg.created_at,
        blocksToAdd,
        isFirstApproval ? "main" : `ov-${participant.id}`,
      );

      setMessageMeta((prev) => {
        const cur = prev[msg.id];
        const prevApplauded = cur?.applaudedBy ?? [];
        if (prevApplauded.includes(participant.id)) return prev;
        return {
          ...prev,
          [msg.id]: {
            status: "awarded",
            reason: null,
            applaudedBy: [...prevApplauded, participant.id],
            blocksAwarded: (cur?.blocksAwarded ?? 0) + blocksToAdd,
            challengeIndex: cur?.challengeIndex ?? challengeIndexRef.current,
            isBonus: cur?.isBonus ?? false,
          },
        };
      });

      if (isFirstApproval) {
        setLastBlockParticipantId(msg.participant_id);
        challengeRef.current = nextChallenge;
        challengeIndexRef.current = nextChallengeIndex;
        setCurrentChallenge(nextChallenge);
        setChallengeIndex(nextChallengeIndex);
      }

      try {
        await dbChannelRef.current?.send({
          type: "broadcast",
          event: "message_applause",
          payload: {
            messageId: msg.id,
            authorId: msg.participant_id,
            authorLang: msg.source_language,
            authorPuppet: msg.sender?.puppet,
            createdAt: msg.created_at,
            byParticipantId: participant.id,
            blocksToAdd,
            isFirstApproval,
            nextChallengeId: nextChallenge.id,
            nextChallengeIndex,
          },
        });
      } catch {
        // ignore broadcast errors
      }
    },
    [participant.id, participant.room_id, appendAwardedBlocks],
  );

  const booMessage = useCallback(
    async (messageId: string) => {
      const msg = messagesRef.current.find((message) => message.id === messageId);
      const meta = messageMetaRef.current[messageId];
      if (
        !msg ||
        msg.participant_id === participant.id ||
        meta?.status !== "pending_applause" ||
        meta.challengeIndex !== challengeIndexRef.current
      ) {
        return;
      }

      const nextChallengeIndex = challengeIndexRef.current + 1;
      const nextChallenge = getChallengeForIndex(nextChallengeIndex);
      lastBlockParticipantRef.current = msg.participant_id;
      setLastBlockParticipantId(msg.participant_id);
      const updatedMeta: MessageBlockMeta = {
        ...meta,
        status: "booed",
        reason: null,
        blocksAwarded: 0,
      };
      messageMetaRef.current = { ...messageMetaRef.current, [messageId]: updatedMeta };
      setMessageMeta((prev) => {
        const current = prev[messageId];
        if (current?.status !== "pending_applause") return prev;
        return {
          ...prev,
          [messageId]: {
            ...current,
            status: "booed",
            reason: null,
            blocksAwarded: 0,
          },
        };
      });
      challengeRef.current = nextChallenge;
      challengeIndexRef.current = nextChallengeIndex;
      setCurrentChallenge(nextChallenge);
      setChallengeIndex(nextChallengeIndex);

      try {
        await dbChannelRef.current?.send({
          type: "broadcast",
          event: "message_boo",
          payload: {
            messageId,
            nextChallengeIndex,
            lastBlockParticipantId: msg.participant_id,
          },
        });
      } catch {
        // The local round still advances if the broadcast is unavailable.
      }
    },
    [participant.id],
  );

  const restartRound = useCallback(async () => {
    setRestarting(true);
    const resetAt = new Date().toISOString();
    let freshTower = freshTowerRef.current;

    try {
      const resetRes = await runResetRoom({ data: { roomId: participant.room_id } });
      if (!resetRes?.ok) {
        freshTower = true;
      }
    } catch {
      freshTower = true;
    }

    if (freshTower) {
      freshTowerRef.current = true;
    }

    // If server reset deleted participants in DB, re-insert our participant record so messaging continues working
    try {
      const { data: existing } = await supabase
        .from("participants")
        .select("id")
        .eq("id", participant.id)
        .maybeSingle();
      if (!existing) {
        await supabase.from("participants").insert({
          id: participant.id,
          room_id: participant.room_id,
          display_name: participant.display_name,
          language: participant.language,
          puppet: participant.puppet,
          joined_at: participant.joined_at,
        });
      }
    } catch {
      // ignore if participant row still exists
    }

    setChatSince(resetAt);
    setTowerSince(resetAt);
    setMessages([]);
    setTranslations({});
    setPendingIds(new Set());
    setFailedIds(new Set());
    setTowerBlocks([]);
    setLatestBlockId(null);
    setActiveSpeech(null);
    setMessageMeta({});
    lastBlockParticipantRef.current = null;
    setLastBlockParticipantId(null);
    challengeIndexRef.current = 0;
    challengeRef.current = STAGE_CHALLENGES[0]!;
    setChallengeIndex(0);
    setCurrentChallenge(STAGE_CHALLENGES[0]!);
    messagePuppetRef.current.clear();
    messageParticipantRef.current.clear();
    requestedTranslationsRef.current.clear();

    try {
      await dbChannelRef.current?.send({
        type: "broadcast",
        event: "round_reset",
        payload: { resetAt, freshTower },
      });
    } catch {
      // ignore broadcast errors
    } finally {
      setRestarting(false);
    }
  }, [participant, runResetRoom]);

  const leaveRoom = useCallback(async () => {
    setLeaving(true);
    try {
      const channel = presenceChannelRef.current;
      let onlineIds = onlineRef.current.map((p) => p.id);

      if (channel) {
        const state = channel.presenceState<ParticipantSession>();
        const liveIds: string[] = [];
        for (const entries of Object.values(state)) {
          const first = entries[0];
          if (first && typeof first.id === "string") {
            liveIds.push(first.id);
          }
        }
        if (liveIds.length > 0) {
          onlineIds = liveIds;
        }
      }

      if (shouldResetRoomOnLeave(participant.id, onlineIds)) {
        await runResetRoom({ data: { roomId: participant.room_id } });
      }

      if (channel) {
        await channel.untrack();
      }
    } catch (err) {
      console.error("[room-leave] Failed to reset room on leave:", err);
    } finally {
      setMessages([]);
      setTranslations({});
      setTowerBlocks([]);
      setLatestBlockId(null);
      setActiveSpeech(null);
      messagePuppetRef.current.clear();
      messageParticipantRef.current.clear();
      setLeaving(false);
    }
  }, [participant.id, participant.room_id, runResetRoom]);

  return {
    messages,
    translations,
    pendingIds,
    failedIds,
    towerBlocks,
    latestBlockId,
    onlineParticipants,
    activeSpeech,
    currentChallenge,
    challengeIndex,
    isBonusRound: isBonusChallengeRound(challengeIndex),
    lastBlockParticipantId,
    messageMeta,
    loadingRoom,
    sending,
    leaving,
    restarting,
    sendMessage,
    applaudMessage,
    booMessage,
    restartRound,
    leaveRoom,
  };
}
