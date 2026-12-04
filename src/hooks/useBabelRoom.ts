import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { resetRoomFn } from "@/lib/room.functions";
import { translateMessageFn } from "@/lib/translate.functions";
import {
  getCrossLanguageTargets,
  isLanguageCode,
  isPuppetId,
  MAX_MESSAGES_HISTORY,
  MAX_TOWER_BLOCKS,
  pickRandomGesture,
  shouldAddTowerBlock,
  shouldResetRoomOnLeave,
  shouldTranslateForViewer,
  validateMessageText,
  type BabelMessage,
  type LanguageCode,
  type ParticipantSession,
  type PuppetGesture,
  type PuppetId,
  type TowerBlock,
} from "@/lib/babel";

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
<<<<<<< HEAD
  const [restarting, setRestarting] = useState(false);

  const [chatSince, setChatSince] = useState(participant.joined_at);
  const [towerSince, setTowerSince] = useState(
    participant.tower_since ?? participant.joined_at,
  );
  const freshTowerRef = useRef<boolean>(Boolean(participant.fresh_tower));
  freshTowerRef.current = Boolean(participant.fresh_tower) || freshTowerRef.current;
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

  const runTranslate = useServerFn(translateMessageFn);
  const runTranslateRef = useRef(runTranslate);
  runTranslateRef.current = runTranslate;
  const runResetRoom = useServerFn(resetRoomFn);
  const presenceChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
<<<<<<< HEAD
  const dbChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

  const participantsCacheRef = useRef<Map<string, ParticipantSession>>(
    new Map([[participant.id, participant]]),
  );
  const onlineRef = useRef<ParticipantSession[]>([participant]);
  onlineRef.current = onlineParticipants;

  const towerCountRef = useRef<number>(0);
  towerCountRef.current = towerBlocks.length;

  const messagePuppetRef = useRef<Map<string, PuppetId>>(new Map());
<<<<<<< HEAD
  const messageParticipantRef = useRef<Map<string, string>>(new Map());
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
        const useFreshTower = freshTowerRef.current;
        const blocksQuery = supabase
          .from("tower_blocks")
          .select("id, room_id, message_id, language, position, created_at")
          .eq("room_id", participant.room_id);

        const [messagesRes, blocksRes, freshTowerMsgsRes] = await Promise.all([
=======
        const [messagesRes, blocksRes] = await Promise.all([
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          supabase
            .from("messages")
            .select(
              "id, room_id, participant_id, original_text, source_language, gesture, created_at, participants(id, room_id, display_name, language, puppet, joined_at)",
            )
            .eq("room_id", participant.room_id)
<<<<<<< HEAD
            .gte("created_at", chatSince)
            .order("created_at", { ascending: false })
            .limit(MAX_MESSAGES_HISTORY),
          useFreshTower
            ? Promise.resolve({ data: null })
            : blocksQuery.order("position", { ascending: true }).limit(MAX_TOWER_BLOCKS),
          useFreshTower
            ? supabase
                .from("messages")
                .select(
                  "id, room_id, participant_id, source_language, created_at, participants(puppet)",
                )
                .eq("room_id", participant.room_id)
                .gte("created_at", towerSince)
                .order("created_at", { ascending: true })
                .limit(MAX_TOWER_BLOCKS)
            : Promise.resolve({ data: null }),
=======
            .order("created_at", { ascending: false })
            .limit(MAX_MESSAGES_HISTORY),
          supabase
            .from("tower_blocks")
            .select("id, room_id, message_id, language, position, created_at")
            .eq("room_id", participant.room_id)
            .order("position", { ascending: true })
            .limit(MAX_TOWER_BLOCKS),
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
          messageParticipantRef.current.set(msg.id, msg.participant_id);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          if (msg.sender?.puppet) {
            messagePuppetRef.current.set(msg.id, msg.sender.puppet);
          }
        }

<<<<<<< HEAD
        if (useFreshTower) {
          const derivedBlocks: TowerBlock[] = (freshTowerMsgsRes.data ?? [])
            .filter((row) => isLanguageCode(row.source_language))
            .slice(0, MAX_TOWER_BLOCKS)
            .map((row, idx) => {
              const p = row.participants as unknown as { puppet: string } | null;
              const blockPuppet =
                p && isPuppetId(p.puppet)
                  ? p.puppet
                  : messagePuppetRef.current.get(row.id);
              if (blockPuppet) messagePuppetRef.current.set(row.id, blockPuppet);
              messageParticipantRef.current.set(row.id, row.participant_id);
              return {
                id: `local-block-${row.id}`,
                room_id: row.room_id,
                message_id: row.id,
                language: row.source_language as LanguageCode,
                ...(blockPuppet ? { puppet: blockPuppet } : {}),
                participant_id: row.participant_id,
                position: idx + 1,
                created_at: row.created_at,
              };
            });
          setTowerBlocks(derivedBlocks);
        } else {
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
          setTowerBlocks(formattedBlocks);
        }

=======
        const missingBlockMsgIds = Array.from(
          new Set(
            (blocksRes.data ?? [])
              .map((b) => b.message_id)
              .filter((id) => !messagePuppetRef.current.has(id)),
          ),
        );

        if (missingBlockMsgIds.length > 0) {
          const { data: blockMsgRows } = await supabase
            .from("messages")
            .select("id, participants(puppet)")
            .in("id", missingBlockMsgIds);

          if (!cancelled && blockMsgRows) {
            for (const row of blockMsgRows) {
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
            return {
              id: b.id,
              room_id: b.room_id,
              message_id: b.message_id,
              language: b.language as LanguageCode,
              ...(blockPuppet ? { puppet: blockPuppet } : {}),
              position: b.position,
              created_at: b.created_at,
            };
          });
        setTowerBlocks(formattedBlocks);

>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
  }, [
    participant.room_id,
    participant.language,
    chatSince,
    towerSince,
    requestTranslations,
  ]);
=======
  }, [participant.room_id, participant.language, requestTranslations]);
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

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

    const instanceUid = Math.random().toString(36).slice(2, 10);
    const dbChannel = supabase
      .channel(`torre-de-babel-db-${participant.room_id}-${instanceUid}`)
      .on(
<<<<<<< HEAD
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
          messagePuppetRef.current.clear();
          messageParticipantRef.current.clear();
          requestedTranslationsRef.current.clear();
        },
      )
      .on(
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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

<<<<<<< HEAD
          messageParticipantRef.current.set(incoming.id, incoming.participant_id);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          if (incoming.sender?.puppet) {
            messagePuppetRef.current.set(incoming.id, incoming.sender.puppet);
          }

<<<<<<< HEAD
          if (freshTowerRef.current) {
            setTowerBlocks((prev) => {
              if (
                prev.length >= MAX_TOWER_BLOCKS ||
                prev.some((b) => b.message_id === incoming.id)
              ) {
                return prev;
              }
              const nextBlock: TowerBlock = {
                id: `local-block-${incoming.id}`,
                room_id: incoming.room_id,
                message_id: incoming.id,
                language: incoming.source_language,
                ...(incoming.sender?.puppet ? { puppet: incoming.sender.puppet } : {}),
                participant_id: incoming.participant_id,
                position: prev.length + 1,
                created_at: incoming.created_at,
              };
              setLatestBlockId(nextBlock.id);
              return [...prev, nextBlock];
            });
          } else {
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

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
        async (payload) => {
=======
        (payload) => {
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          const row = payload.new as {
            id: string;
            room_id: string;
            message_id: string;
            language: string;
            position: number;
            created_at: string;
          };
<<<<<<< HEAD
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

=======
          if (!isLanguageCode(row.language)) return;
          const blockPuppet = messagePuppetRef.current.get(row.message_id);
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          const block: TowerBlock = {
            id: row.id,
            room_id: row.room_id,
            message_id: row.message_id,
            language: row.language,
            ...(blockPuppet ? { puppet: blockPuppet } : {}),
<<<<<<< HEAD
            ...(blockParticipantId ? { participant_id: blockParticipantId } : {}),
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
            position: row.position,
            created_at: row.created_at,
          };
          setTowerBlocks((prev) => {
            if (prev.some((b) => b.id === block.id || b.position === block.position)) {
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
      .subscribe();
<<<<<<< HEAD
    dbChannelRef.current = dbChannel;
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

    return () => {
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
      presenceChannelRef.current = null;
<<<<<<< HEAD
      dbChannelRef.current = null;
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
      void supabase.removeChannel(presenceChannel);
      void supabase.removeChannel(dbChannel);
    };
  }, [participant, requestTranslations, triggerSpeech]);

  const sendMessage = useCallback(
    async (rawText: string): Promise<{ ok: boolean; error?: string }> => {
      const check = validateMessageText(rawText);
      if (!check.valid) {
        return { ok: false, error: check.error ?? "Mensagem inválida." };
      }

      setSending(true);
      try {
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
<<<<<<< HEAD
        messageParticipantRef.current.set(inserted.id, participant.id);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

        triggerSpeech({
          messageId: createdMessage.id,
          participantId: participant.id,
          senderName: participant.display_name,
          sourceLanguage: participant.language,
          puppet: participant.puppet,
          originalText: createdMessage.original_text,
          gesture,
        });

        const presentLangs = onlineRef.current.map((p) => p.language);
        const otherTargetLangs = getCrossLanguageTargets(participant.language, presentLangs);

        if (shouldAddTowerBlock(participant.language, presentLangs, towerCountRef.current)) {
<<<<<<< HEAD
          let addedBlock: TowerBlock | null = null;

          if (!freshTowerRef.current) {
            const { data: blockData } = await supabase
              .from("tower_blocks")
              .insert({
                room_id: participant.room_id,
                message_id: inserted.id,
                language: participant.language,
                position: 0,
              })
              .select("id, room_id, message_id, language, position, created_at")
              .maybeSingle();

            if (blockData && isLanguageCode(blockData.language)) {
              addedBlock = {
                id: blockData.id,
                room_id: blockData.room_id,
                message_id: blockData.message_id,
                language: blockData.language,
                puppet: participant.puppet,
                participant_id: participant.id,
                position: blockData.position,
                created_at: blockData.created_at,
              };
            } else {
              // Database hit stale position cap (e.g. without service_role reset)
              freshTowerRef.current = true;
            }
          }

          if (!addedBlock && freshTowerRef.current) {
            addedBlock = {
              id: `local-block-${inserted.id}`,
              room_id: participant.room_id,
              message_id: inserted.id,
              language: participant.language,
              puppet: participant.puppet,
              participant_id: participant.id,
              position: towerCountRef.current + 1,
              created_at: inserted.created_at,
            };
          }

          if (addedBlock) {
            const finalBlock = addedBlock;
            setTowerBlocks((prev) => {
              if (
                prev.length >= MAX_TOWER_BLOCKS ||
                prev.some(
                  (b) =>
                    b.id === finalBlock.id ||
                    b.message_id === finalBlock.message_id,
                )
              ) {
                return prev;
              }
              const next = [...prev, finalBlock]
                .sort((a, b) => a.position - b.position)
                .slice(0, MAX_TOWER_BLOCKS);
              return next;
            });
            setLatestBlockId(finalBlock.id);
=======
          const { data: blockData } = await supabase
            .from("tower_blocks")
            .insert({
              room_id: participant.room_id,
              message_id: inserted.id,
              language: participant.language,
              position: 0,
            })
            .select("id, room_id, message_id, language, position, created_at")
            .maybeSingle();

          if (blockData && isLanguageCode(blockData.language)) {
            const newBlock: TowerBlock = {
              id: blockData.id,
              room_id: blockData.room_id,
              message_id: blockData.message_id,
              language: blockData.language,
              puppet: participant.puppet,
              position: blockData.position,
              created_at: blockData.created_at,
            };
            setTowerBlocks((prev) => {
              if (prev.some((b) => b.id === newBlock.id || b.position === newBlock.position)) {
                return prev;
              }
              return [...prev, newBlock]
                .sort((a, b) => a.position - b.position)
                .slice(0, MAX_TOWER_BLOCKS);
            });
            setLatestBlockId(newBlock.id);
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          }
        }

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
    [participant, requestTranslations, triggerSpeech],
  );

<<<<<<< HEAD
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

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
      messageParticipantRef.current.clear();
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
    loadingRoom,
    sending,
    leaving,
<<<<<<< HEAD
    restarting,
    sendMessage,
    restartRound,
=======
    sendMessage,
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
    leaveRoom,
  };
}